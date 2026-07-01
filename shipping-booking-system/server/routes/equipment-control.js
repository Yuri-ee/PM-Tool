const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireModule, PERMISSION_LEVELS } = require('../middleware/auth');
const { getNextNumber, logAudit } = require('../utils/helpers');

const router = express.Router();

const SUBMODULES = {
  'ec-hustling-in': {
    table: 'booking_ec_hustling_in',
    status: null,
    fields: ['from_depot_id', 'to_depot_id', 'transfer_date', 'remarks'],
  },
  'ec-in': {
    table: 'booking_ec_in',
    status: 'ec_complete',
    eir: true,
    fields: ['return_depot_id', 'return_date', 'container_condition', 'eir_no', 'remarks'],
  },
};

router.put('/:bookingId/:subModule', requireAuth, requireModule('equipment-control', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const config = SUBMODULES[req.params.subModule];
    if (!config) return res.status(400).json({ error: 'Invalid sub-module' });

    const user = req.session.user;
    const bookingId = req.params.bookingId;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!bookings.length) return res.status(404).json({ error: 'Booking not found' });

    const booking = bookings[0];
    if (booking.destination_branch_id !== user.branch_id && !user.is_admin) {
      return res.status(403).json({ error: 'Equipment Control is inbound-only for your branch' });
    }

    const data = {};
    for (const f of config.fields) {
      if (req.body[f] !== undefined) data[f] = req.body[f] || null;
    }

    if (config.eir && !data.eir_no) data.eir_no = await getNextNumber('EIR', user.branch_id);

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

    await logAudit(user.id, 'UPDATE', `EC-${req.params.subModule}`, bookingId, config.table, bookingId, null, data, req.ip);

    const [rows] = await pool.query(`SELECT * FROM ${config.table} WHERE booking_id = ?`, [bookingId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update equipment control record' });
  }
});

module.exports = router;
