const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireModule, PERMISSION_LEVELS } = require('../middleware/auth');
const { getNextNumber, logAudit } = require('../utils/helpers');

const router = express.Router();

const SUBMODULES = {
  'docs-out': {
    table: 'booking_docs_out',
    status: 'docs_out_complete',
    branchSide: 'out',
    bl: true,
    eir: true,
    fields: ['pickup_mty_date', 'gate_in_date', 'gate_in_depot_id', 'seal_no', 'bl_no', 'bl_date', 'shipment_status', 'eir_no', 'remarks'],
  },
  'docs-hustling-out': {
    table: 'booking_docs_hustling_out',
    status: null,
    branchSide: 'out',
    fields: ['from_depot_id', 'to_depot_id', 'transfer_date', 'document_ref', 'remarks'],
  },
  'docs-in': {
    table: 'booking_docs_in',
    status: 'docs_in_complete',
    branchSide: 'in',
    do: true,
    fields: ['do_no', 'do_date', 'delivery_date', 'payment_status_ref', 'delivery_remarks'],
  },
};

function checkBranchAccess(user, booking, side) {
  if (user.is_admin) return true;
  if (side === 'out') return booking.origin_branch_id === user.branch_id;
  if (side === 'in') return booking.destination_branch_id === user.branch_id;
  return false;
}

router.put('/:bookingId/:subModule', requireAuth, requireModule('documentation', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const config = SUBMODULES[req.params.subModule];
    if (!config) return res.status(400).json({ error: 'Invalid sub-module' });

    const user = req.session.user;
    const bookingId = req.params.bookingId;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!bookings.length) return res.status(404).json({ error: 'Booking not found' });

    const booking = bookings[0];
    if (!checkBranchAccess(user, booking, config.branchSide)) {
      return res.status(403).json({ error: 'Branch access denied for this documentation sub-process' });
    }

    const data = {};
    for (const f of config.fields) {
      if (req.body[f] !== undefined) data[f] = req.body[f] || null;
    }

    if (config.bl && !data.bl_no) data.bl_no = await getNextNumber('BL', user.branch_id);
    if (config.eir && !data.eir_no) data.eir_no = await getNextNumber('EIR', user.branch_id);
    if (config.do && !data.do_no) data.do_no = await getNextNumber('DO', user.branch_id);

    const cols = Object.keys(data);
    const placeholders = cols.map(() => '?').join(', ');
    const updates = cols.map((c) => `${c} = VALUES(${c})`).join(', ');

    await pool.query(
      `INSERT INTO ${config.table} (booking_id, ${cols.join(', ')}, completed_by, completed_at)
       VALUES (?, ${placeholders}, ?, NOW())
       ON DUPLICATE KEY UPDATE ${updates}, completed_by = VALUES(completed_by), completed_at = NOW()`,
      [bookingId, ...cols.map((c) => data[c]), user.id]
    );

    if (config.status) {
      const newStatus = config.status;
      const transitStatus = config.branchSide === 'out' ? 'in_transit' : newStatus;
      await pool.query('UPDATE bookings SET status = ? WHERE id = ?', [transitStatus === 'docs_out_complete' ? 'in_transit' : newStatus, bookingId]);
    }

    await logAudit(user.id, 'UPDATE', `DOCS-${req.params.subModule}`, bookingId, config.table, bookingId, null, data, req.ip);

    const [rows] = await pool.query(`SELECT * FROM ${config.table} WHERE booking_id = ?`, [bookingId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update documentation record' });
  }
});

module.exports = router;
