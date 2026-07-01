const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const [users] = await pool.query(
      `SELECT u.*, b.code AS branch_code, b.name AS branch_name,
              d.code AS department_code, d.name AS department_name, d.module_key
       FROM users u
       JOIN branches b ON b.id = u.branch_id
       JOIN departments d ON d.id = u.department_id
       WHERE u.username = ? AND u.is_active = 1`,
      [username]
    );

    const user = users[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const [perms] = await pool.query(
      `SELECT d.name AS department_name, rp.module_name, rp.permission_level
       FROM roles_permissions rp
       JOIN departments d ON d.id = rp.department_id
       WHERE rp.department_id = ?`,
      [user.department_id]
    );

    const permissions = { [user.department_name]: {} };
    for (const p of perms) {
      permissions[user.department_name][p.module_name] = p.permission_level;
    }

    if (user.is_admin) {
      const modules = ['CSR', 'Dispatching', 'Documentation', 'Equipment Control', 'Billing'];
      for (const m of modules) {
        permissions[user.department_name][m] = 3;
      }
    }

    req.session.user = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      branch_id: user.branch_id,
      branch_code: user.branch_code,
      branch_name: user.branch_name,
      department_id: user.department_id,
      department_code: user.department_code,
      department_name: user.department_name,
      module_key: user.module_key,
      is_admin: !!user.is_admin,
      permissions,
    };

    res.json({
      user: req.session.user,
      modules: getAccessibleModules(req.session.user),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ message: 'Logged out' });
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: req.session.user,
    modules: getAccessibleModules(req.session.user),
  });
});

function getAccessibleModules(user) {
  const moduleMap = {
    CSR: { key: 'csr', label: 'CSR', path: '/modules/csr/' },
    Dispatching: { key: 'dispatching', label: 'Dispatching', path: '/modules/dispatching/' },
    Documentation: { key: 'documentation', label: 'Documentation', path: '/modules/documentation/' },
    'Equipment Control': { key: 'equipment-control', label: 'Equipment Control', path: '/modules/equipment-control/' },
    Billing: { key: 'billing', label: 'Billing', path: '/modules/billing/' },
  };

  const perms = user.permissions?.[user.department_name] || {};
  return Object.entries(moduleMap)
    .filter(([name]) => (perms[name] ?? 0) > 0 || user.is_admin)
    .map(([, mod]) => mod);
}

module.exports = router;
