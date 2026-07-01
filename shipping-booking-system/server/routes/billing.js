const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireModule, PERMISSION_LEVELS } = require('../middleware/auth');
const { getNextNumber, logAudit } = require('../utils/helpers');

const router = express.Router();

router.put('/:bookingId', requireAuth, requireModule('billing', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const user = req.session.user;
    const bookingId = req.params.bookingId;
    const [bookings] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!bookings.length) return res.status(404).json({ error: 'Booking not found' });

    const {
      customer_id, invoice_no, invoice_date, payment_mode,
      payment_status, amount, currency, remarks,
    } = req.body;

    const invNo = invoice_no || await getNextNumber('INVOICE', null);

    await pool.query(
      `INSERT INTO billing (booking_id, invoice_no, invoice_date, customer_id, payment_mode, payment_status, amount, currency, remarks, completed_by, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         invoice_no = VALUES(invoice_no), invoice_date = VALUES(invoice_date),
         customer_id = VALUES(customer_id), payment_mode = VALUES(payment_mode),
         payment_status = VALUES(payment_status), amount = VALUES(amount),
         currency = VALUES(currency), remarks = VALUES(remarks),
         completed_by = VALUES(completed_by), completed_at = NOW()`,
      [
        bookingId, invNo, invoice_date || null, customer_id || bookings[0].customer_id,
        payment_mode || null, payment_status || 'unpaid', amount || null,
        currency || 'PHP', remarks || null, user.id,
      ]
    );

    const closeBooking = payment_status === 'paid' || payment_status === 'waived';
    await pool.query(
      'UPDATE bookings SET status = ? WHERE id = ?',
      [closeBooking ? 'closed' : 'billing_complete', bookingId]
    );

    await logAudit(user.id, 'UPDATE', 'BILLING', bookingId, 'billing', bookingId, null, req.body, req.ip);

    const [rows] = await pool.query('SELECT * FROM billing WHERE booking_id = ?', [bookingId]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update billing record' });
  }
});

module.exports = router;
