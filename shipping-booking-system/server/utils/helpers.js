const pool = require('../config/db');

async function getNextNumber(sequenceType, branchId = null) {
  const year = new Date().getFullYear();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT id, last_number, prefix FROM reference_number_sequences
       WHERE sequence_type = ? AND year = ?
       AND (branch_id = ? OR (branch_id IS NULL AND ? IS NULL))
       FOR UPDATE`,
      [sequenceType, year, branchId, branchId]
    );

    let seq = rows[0];
    if (!seq) {
      const prefix = branchId ? `${sequenceType}-${year}` : sequenceType;
      const [result] = await conn.query(
        `INSERT INTO reference_number_sequences (sequence_type, branch_id, year, last_number, prefix)
         VALUES (?, ?, ?, 0, ?)`,
        [sequenceType, branchId, year, prefix]
      );
      seq = { id: result.insertId, last_number: 0, prefix };
    }

    const nextNum = seq.last_number + 1;
    await conn.query(
      'UPDATE reference_number_sequences SET last_number = ? WHERE id = ?',
      [nextNum, seq.id]
    );

    await conn.commit();

    const branchCode = branchId ? await getBranchCode(branchId) : '';
    const prefix = seq.prefix || sequenceType;
    const padded = String(nextNum).padStart(5, '0');
    return `${prefix}-${year}-${padded}`;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getBranchCode(branchId) {
  const [rows] = await pool.query('SELECT code FROM branches WHERE id = ?', [branchId]);
  return rows[0]?.code || '';
}

async function logAudit(userId, action, module, bookingId, tableName, recordId, oldValues, newValues, ip) {
  await pool.query(
    `INSERT INTO audit_log (user_id, action, module, booking_id, table_name, record_id, old_values, new_values, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId, action, module, bookingId, tableName, recordId,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      ip,
    ]
  );
}

module.exports = { getNextNumber, logAudit };
