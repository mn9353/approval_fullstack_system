const query = require('../lib/dbQuery');

async function getAllUsers() {
  return query('SELECT * FROM users');
}

async function findByLoginIdentifier(identifier) {
  const rows = await query(
    `
      SELECT id, name, email, password_hash, employee_code, role_id, manager_id, is_active, created_at, updated_at, department
      FROM users
      WHERE (email = ? OR employee_code = ? OR name = ?)
      LIMIT 1
    `,
    [identifier, identifier, identifier]
  );

  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(
    'SELECT id, name, role_id, manager_id, is_active FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function updatePasswordHashById(id, passwordHash) {
  await query('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [passwordHash, id]);
}

async function findDirectActiveReportees(managerIds) {
  if (!managerIds.length) return [];
  const placeholders = managerIds.map(() => '?').join(', ');
  return query(`SELECT id FROM users WHERE manager_id IN (${placeholders}) AND is_active = 1`, managerIds);
}

async function findByEmail(email) {
  const rows = await query(
    'SELECT id, email FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function getMaxEmployeeCodeNumber() {
  const rows = await query(
    `
      SELECT MAX(CAST(SUBSTRING(employee_code, 4) AS UNSIGNED)) AS max_code
      FROM users
      WHERE employee_code REGEXP '^EMP[0-9]+$'
    `
  );

  return Number(rows[0]?.max_code || 0);
}

async function findActiveTeamLeadByDepartment(department) {
  const rows = await query(
    `
      SELECT id, manager_id
      FROM users
      WHERE role_id = 3
        AND is_active = 1
        AND department = ?
      ORDER BY id ASC
      LIMIT 1
    `,
    [department]
  );
  return rows[0] || null;
}

async function findActiveManagerByDepartment(department) {
  const rows = await query(
    `
      SELECT m.id
      FROM users m
      INNER JOIN users tl
        ON tl.manager_id = m.id
       AND tl.role_id = 3
       AND tl.is_active = 1
       AND tl.department = ?
      WHERE m.role_id = 2
        AND m.is_active = 1
      GROUP BY m.id
      ORDER BY COUNT(*) DESC, m.id ASC
      LIMIT 1
    `,
    [department]
  );
  return rows[0] || null;
}

async function findAnyActiveManager() {
  const rows = await query(
    `
      SELECT id
      FROM users
      WHERE role_id = 2 AND is_active = 1
      ORDER BY id ASC
      LIMIT 1
    `
  );
  return rows[0] || null;
}

async function findAnyActiveLeadership() {
  const rows = await query(
    `
      SELECT id
      FROM users
      WHERE role_id = 1 AND is_active = 1
      ORDER BY id ASC
      LIMIT 1
    `
  );
  return rows[0] || null;
}

async function createUser({
  name,
  email,
  passwordHash,
  employeeCode,
  roleId,
  managerId,
  department
}) {
  const result = await query(
    `
      INSERT INTO users
        (name, email, password_hash, employee_code, role_id, manager_id, is_active, department, created_at, updated_at)
      VALUES
        (?, ?, ?, ?, ?, ?, 1, ?, NOW(), NOW())
    `,
    [name, email, passwordHash, employeeCode, roleId, managerId, department]
  );

  return result.insertId;
}

async function findUserSafeById(id) {
  const rows = await query(
    `
      SELECT id, name, email, employee_code, role_id, manager_id, is_active, created_at, updated_at, department
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  getAllUsers,
  findByLoginIdentifier,
  findById,
  updatePasswordHashById,
  findDirectActiveReportees,
  findByEmail,
  getMaxEmployeeCodeNumber,
  findActiveTeamLeadByDepartment,
  findActiveManagerByDepartment,
  findAnyActiveManager,
  findAnyActiveLeadership,
  createUser,
  findUserSafeById
};
