const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/ports', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT id, code, name FROM ports WHERE is_active = 1 ORDER BY name');
  res.json(rows);
});

router.get('/branches', requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT b.id, b.code, b.name, p.code AS port_code
     FROM branches b LEFT JOIN ports p ON p.id = b.port_id
     WHERE b.is_active = 1 ORDER BY b.name`
  );
  res.json(rows);
});

router.get('/depots', requireAuth, async (req, res) => {
  const { port_id } = req.query;
  let sql = `SELECT td.id, td.code, td.name, td.port_id, td.depot_group, p.code AS port_code
             FROM terminal_depots td JOIN ports p ON p.id = td.port_id WHERE td.is_active = 1`;
  const params = [];
  if (port_id) {
    sql += ' AND td.port_id = ?';
    params.push(port_id);
  }
  sql += ' ORDER BY td.name';
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

router.get('/places', requireAuth, async (req, res) => {
  const { q, port_id, limit = 50 } = req.query;
  let sql = `SELECT id, code, name, port_id FROM places WHERE is_active = 1`;
  const params = [];
  if (q) {
    sql += ' AND (name LIKE ? OR code LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  if (port_id) {
    sql += ' AND (port_id = ? OR port_id IS NULL)';
    params.push(port_id);
  }
  sql += ' ORDER BY name LIMIT ?';
  params.push(parseInt(limit, 10));
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

router.get('/vessels', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT id, code, name FROM vessels WHERE is_active = 1 ORDER BY name');
  res.json(rows);
});

router.get('/customers', requireAuth, async (req, res) => {
  const { q } = req.query;
  let sql = 'SELECT id, code, name, accreditation_status FROM customers WHERE is_active = 1';
  const params = [];
  if (q) {
    sql += ' AND (name LIKE ? OR code LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY name LIMIT 100';
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

router.get('/shippers', requireAuth, async (req, res) => {
  const { q } = req.query;
  let sql = 'SELECT id, code, name, customer_id FROM shippers WHERE is_active = 1';
  const params = [];
  if (q) {
    sql += ' AND (name LIKE ? OR code LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY name LIMIT 100';
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

router.get('/consignees', requireAuth, async (req, res) => {
  const { q } = req.query;
  let sql = 'SELECT id, code, name, address FROM consignees WHERE is_active = 1';
  const params = [];
  if (q) {
    sql += ' AND (name LIKE ? OR code LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY name LIMIT 100';
  const [rows] = await pool.query(sql, params);
  res.json(rows);
});

module.exports = router;
