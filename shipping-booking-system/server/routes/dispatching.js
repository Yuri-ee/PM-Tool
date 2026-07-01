const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireModule, PERMISSION_LEVELS } = require('../middleware/auth');
const { getNextNumber, logAudit } = require('../utils/helpers');

const router = express.Router();

const SUBMODULES = {
  'dispatch-out': {
    table: 'booking_dispatch_out',
    status: 'dispatch_out_complete',
    branchSide: 'out',
    tdn: true,
    fields: ['tdn_no', 'appointment_date', 'trucker_name', 'trucker_plate', 'driver_name', 'driver_contact', 'remarks'],
  },
  'dispatch-hustling-out': {
    table: 'booking_dispatch_hustling_out',
    status: null,
    branchSide: 'out',
    fields: ['from_depot_id', 'to_depot_id', 'trucker_name', 'trucker_plate', 'transfer_date', 'remarks'],
  },
  'dispatch-in': {
    table: 'booking_dispatch_in',
    status: 'dispatch_in_complete',
    branchSide: 'in',
    tdn: true,
    fields: ['tdn_no', 'appointment_date', 'trucker_name', 'trucker_plate', 'driver_name', 'driver_contact', 'remarks'],
  },
  'dispatch-hustling-in': {
    table: 'booking_dispatch_hustling_in',
    status: null,
    branchSide: 'in',
    fields: ['from_depot_id', 'to_depot_id', 'trucker_name', 'trucker_plate', 'transfer_date', 'remarks'],
  },
};

function checkBranchAccess(user, booking, side) {
  if (user.is_admin) return true;
  if (side === 'out') return booking.origin_branch_id === user.branch_id;
  if (side === 'in') return booking.destination_branch_id === user.branch_id;
  return false;
}

router.put('/:bookingId/:subModule', requireAuth, requireModule('dispatching', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const config = SUBMODULES[req.params.subModule];
    if (!config) return res.status(400).json({ error: 'Invalid sub-module' });

    const user = req.session.user;
    const bookingId = req.params.bookingId;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!bookings.length) return res.status(404).json({ error: 'Booking not found' });

    const booking = bookings[0];
    if (!checkBranchAccess(user, booking, config.branchSide)) {
      return res.status(403).json({ error: 'Branch access denied for this dispatch sub-process' });
    }

    const data = {};
    for (const f of config.fields) {
      if (req.body[f] !== undefined) data[f] = req.body[f] || null;
    }

    if (config.tdn && !data.tdn_no) {
      data.tdn_no = await getNextNumber('TDN', user.branch_id);
    }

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
      await pool.query('UPDATE bookings SET status = ? WHERE id = ?', [config.status, bookingId]);
    }

    await logAudit(user.id, 'UPDATE', `DISP-${req.params.subModule}`, bookingId, config.table, bookingId, null, data, req.ip);

    const [rows] = await pool.query(`SELECT * FROM ${config.table} WHERE booking_id = ?`, [bookingId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update dispatch record' });
  }
});

module.exports = router;
