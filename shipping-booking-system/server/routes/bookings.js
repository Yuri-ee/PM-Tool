const express = require('express');
const pool = require('../config/db');
const { requireAuth, requireModule, branchFilterClause, PERMISSION_LEVELS } = require('../middleware/auth');
const { getNextNumber, logAudit } = require('../utils/helpers');

const router = express.Router();

const BOOKING_SELECT = `
  SELECT b.*,
    ob.code AS origin_branch_code, ob.name AS origin_branch_name,
    db.code AS destination_branch_code, db.name AS destination_branch_name,
    pol.code AS pol_code, pol.name AS pol_name,
    pod.code AS pod_code, pod.name AS pod_name,
    c.name AS customer_name, s.name AS shipper_name,
    cn.name AS consignee_name,
    v.name AS vessel_name,
    pa.name AS place_acceptance_name,
    pd.name AS place_delivery_name
  FROM bookings b
  JOIN branches ob ON ob.id = b.origin_branch_id
  JOIN branches db ON db.id = b.destination_branch_id
  JOIN ports pol ON pol.id = b.pol_id
  JOIN ports pod ON pod.id = b.pod_id
  LEFT JOIN customers c ON c.id = b.customer_id
  LEFT JOIN shippers s ON s.id = b.shipper_id
  LEFT JOIN consignees cn ON cn.id = b.consignee_id
  LEFT JOIN vessels v ON v.id = b.vessel_id
  LEFT JOIN places pa ON pa.id = b.place_of_acceptance_id
  LEFT JOIN places pd ON pd.id = b.place_of_delivery_id
`;

router.get('/', requireAuth, requireModule('csr', PERMISSION_LEVELS.VIEW), async (req, res) => {
  try {
    const user = req.session.user;
    const { status, side, q } = req.query;
    const filter = branchFilterClause(user, 'b');

    let sql = `${BOOKING_SELECT} WHERE ${filter.clause}`;
    const params = [...filter.params];

    if (status) {
      sql += ' AND b.status = ?';
      params.push(status);
    }
    if (side === 'out') {
      sql += ' AND b.origin_branch_id = ?';
      params.push(user.branch_id);
    } else if (side === 'in') {
      sql += ' AND b.destination_branch_id = ?';
      params.push(user.branch_id);
    }
    if (q) {
      sql += ' AND (b.booking_no LIKE ? OR b.container_no LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }

    sql += ' ORDER BY b.created_at DESC LIMIT 200';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const user = req.session.user;
    const filter = branchFilterClause(user, 'b');
    const [bookings] = await pool.query(
      `${BOOKING_SELECT} WHERE b.id = ? AND ${filter.clause}`,
      [req.params.id, ...filter.params]
    );
    if (!bookings.length) return res.status(404).json({ error: 'Booking not found' });

    const booking = bookings[0];
    const subModules = await loadSubModules(booking.id);
    res.json({ ...booking, subModules });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch booking' });
  }
});

async function loadSubModules(bookingId) {
  const tables = [
    'booking_csr_in', 'booking_dispatch_out', 'booking_dispatch_hustling_out',
    'booking_dispatch_in', 'booking_dispatch_hustling_in',
    'booking_docs_out', 'booking_docs_hustling_out', 'booking_docs_in',
    'booking_ec_hustling_in', 'booking_ec_in', 'billing',
  ];
  const result = {};
  for (const table of tables) {
    const [rows] = await pool.query(`SELECT * FROM ${table} WHERE booking_id = ?`, [bookingId]);
    result[table] = rows[0] || null;
  }
  return result;
}

router.post('/', requireAuth, requireModule('csr', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const user = req.session.user;
    const {
      destination_branch_id, customer_id, shipper_id, pol_id, pod_id,
      place_of_acceptance_id, place_of_delivery_id, vessel_id, voyage_no,
      container_type, container_qty, container_no, seal_no,
      transport_service, charges_remarks,
    } = req.body;

    if (!pol_id || !pod_id || !destination_branch_id) {
      return res.status(400).json({ error: 'POL, POD, and destination branch are required' });
    }

    const bookingNo = await getNextNumber('BOOKING', user.branch_id);
    const croNo = await getNextNumber('CRO', user.branch_id);

    const [result] = await pool.query(
      `INSERT INTO bookings (
        booking_no, status, origin_branch_id, destination_branch_id,
        customer_id, shipper_id, pol_id, pod_id,
        place_of_acceptance_id, place_of_delivery_id, vessel_id, voyage_no,
        container_type, container_qty, container_no, seal_no,
        transport_service, charges_remarks, cro_no, created_by
      ) VALUES (?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bookingNo, user.branch_id, destination_branch_id,
        customer_id || null, shipper_id || null, pol_id, pod_id,
        place_of_acceptance_id || null, place_of_delivery_id || null,
        vessel_id || null, voyage_no || null,
        container_type || '20GP', container_qty || 1,
        container_no || null, seal_no || null,
        transport_service || null, charges_remarks || null, croNo, user.id,
      ]
    );

    await logAudit(user.id, 'CREATE', 'CSR', result.insertId, 'bookings', result.insertId, null, { booking_no: bookingNo }, req.ip);

    const [bookings] = await pool.query(`${BOOKING_SELECT} WHERE b.id = ?`, [result.insertId]);
    res.status(201).json(bookings[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

router.put('/:id/csr-out', requireAuth, requireModule('csr', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const user = req.session.user;
    const bookingId = req.params.id;
    const [existing] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!existing.length) return res.status(404).json({ error: 'Booking not found' });
    if (existing[0].origin_branch_id !== user.branch_id && !user.is_admin) {
      return res.status(403).json({ error: 'Can only edit CSR-OUT for your branch' });
    }

    const fields = [
      'customer_id', 'shipper_id', 'pol_id', 'pod_id', 'destination_branch_id',
      'place_of_acceptance_id', 'place_of_delivery_id', 'vessel_id', 'voyage_no',
      'container_type', 'container_qty', 'container_no', 'seal_no',
      'transport_service', 'charges_remarks',
    ];
    const updates = [];
    const params = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = ?`);
        params.push(req.body[f] || null);
      }
    }
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });

    updates.push("status = 'csr_out_complete'");
    params.push(bookingId);
    await pool.query(`UPDATE bookings SET ${updates.join(', ')} WHERE id = ?`, params);
    await logAudit(user.id, 'UPDATE', 'CSR-OUT', bookingId, 'bookings', bookingId, existing[0], req.body, req.ip);

    const [bookings] = await pool.query(`${BOOKING_SELECT} WHERE b.id = ?`, [bookingId]);
    res.json(bookings[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update CSR-OUT' });
  }
});

router.put('/:id/csr-in', requireAuth, requireModule('csr', PERMISSION_LEVELS.EDIT_BRANCH), async (req, res) => {
  try {
    const user = req.session.user;
    const bookingId = req.params.id;
    const [existing] = await pool.query('SELECT * FROM bookings WHERE id = ?', [bookingId]);
    if (!existing.length) return res.status(404).json({ error: 'Booking not found' });
    if (existing[0].destination_branch_id !== user.branch_id && !user.is_admin) {
      return res.status(403).json({ error: 'Can only edit CSR-IN for your branch' });
    }

    const { consignee_id, delivery_address, container_no_confirmed, seal_no_confirmed, remarks } = req.body;

    await pool.query(
      `INSERT INTO booking_csr_in (booking_id, consignee_id, delivery_address, container_no_confirmed, seal_no_confirmed, remarks, completed_by, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         consignee_id = VALUES(consignee_id), delivery_address = VALUES(delivery_address),
         container_no_confirmed = VALUES(container_no_confirmed), seal_no_confirmed = VALUES(seal_no_confirmed),
         remarks = VALUES(remarks), completed_by = VALUES(completed_by), completed_at = NOW()`,
      [bookingId, consignee_id, delivery_address, container_no_confirmed, seal_no_confirmed, remarks, user.id]
    );

    await pool.query(
      `UPDATE bookings SET consignee_id = ?, delivery_address = ?, status = 'csr_in_complete' WHERE id = ?`,
      [consignee_id, delivery_address, bookingId]
    );

    await logAudit(user.id, 'UPDATE', 'CSR-IN', bookingId, 'booking_csr_in', bookingId, null, req.body, req.ip);
    const [bookings] = await pool.query(`${BOOKING_SELECT} WHERE b.id = ?`, [bookingId]);
    res.json(bookings[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update CSR-IN' });
  }
});

module.exports = router;
