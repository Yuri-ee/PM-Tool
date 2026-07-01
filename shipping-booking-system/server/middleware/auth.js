const PERMISSION_LEVELS = {
  NONE: 0,
  VIEW: 1,
  EDIT_BRANCH: 2,
  EDIT_ALL: 3,
};

const MODULE_ROUTES = {
  csr: 'CSR',
  dispatching: 'Dispatching',
  documentation: 'Documentation',
  'equipment-control': 'Equipment Control',
  billing: 'Billing',
};

function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function requireModule(moduleKey, minLevel = PERMISSION_LEVELS.VIEW) {
  return (req, res, next) => {
    if (!req.session?.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const department = req.session.user.department_name;
    const permissions = req.session.user.permissions || {};
    const level = permissions[department]?.[MODULE_ROUTES[moduleKey]] ?? PERMISSION_LEVELS.NONE;

    if (level < minLevel) {
      return res.status(403).json({ error: 'Insufficient permissions for this module' });
    }

    req.permissionLevel = level;
    next();
  };
}

function canEditBranch(user, bookingOriginBranchId, bookingDestBranchId, side) {
  const level = user.permissions?.[user.department_name]?.[getModuleForSide(side)] ?? 0;
  if (level >= PERMISSION_LEVELS.EDIT_ALL) return true;
  if (level < PERMISSION_LEVELS.EDIT_BRANCH) return false;

  const userBranchId = user.branch_id;
  if (side === 'out') return userBranchId === bookingOriginBranchId;
  if (side === 'in') return userBranchId === bookingDestBranchId;
  if (side === 'billing') return true;
  return false;
}

function getModuleForSide(side) {
  const map = {
    out_csr: 'CSR',
    in_csr: 'CSR',
    out_dispatch: 'Dispatching',
    in_dispatch: 'Dispatching',
    out_docs: 'Documentation',
    in_docs: 'Documentation',
    in_ec: 'Equipment Control',
    billing: 'Billing',
  };
  return map[side] || 'CSR';
}

function branchFilterClause(user, alias = 'b') {
  if (user.permissions?.[user.department_name]) {
    const maxLevel = Math.max(...Object.values(user.permissions[user.department_name]));
    if (maxLevel >= PERMISSION_LEVELS.EDIT_ALL) return { clause: '1=1', params: [] };
  }

  return {
    clause: `(${alias}.origin_branch_id = ? OR ${alias}.destination_branch_id = ?)`,
    params: [user.branch_id, user.branch_id],
  };
}

module.exports = {
  PERMISSION_LEVELS,
  MODULE_ROUTES,
  requireAuth,
  requireModule,
  canEditBranch,
  branchFilterClause,
};
