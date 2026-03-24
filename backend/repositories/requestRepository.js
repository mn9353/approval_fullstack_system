const query = require('../lib/dbQuery');

async function getPendingTeamRequestsByRequestedByIds(userIds) {
  if (!userIds.length) return [];
  const placeholders = userIds.map(() => '?').join(', ');

  return query(
    `
      SELECT
        r.id,
        r.title,
        r.description,
        r.request_type,
        r.status,
        r.requested_by,
        r.approved_by,
        r.manager_comment,
        r.commented_at,
        r.created_at,
        r.updated_at,
        r.leave_from,
        r.leave_to,
        u.name AS requested_by_name,
        u.employee_code AS requested_by_employee_code,
        u.department AS requested_by_department
      FROM requests r
      INNER JOIN users u ON u.id = r.requested_by
      WHERE r.requested_by IN (${placeholders})
        AND r.status = 'PENDING'
      ORDER BY r.created_at DESC
    `,
    userIds
  );
}

async function getMyRequests(userId) {
  return query(
    `
      SELECT
        r.id,
        r.title,
        r.description,
        r.request_type,
        r.status,
        r.requested_by,
        r.approved_by,
        r.manager_comment,
        r.commented_at,
        r.created_at,
        r.updated_at,
        r.leave_from,
        r.leave_to,
        approver.name AS approver_name
      FROM requests r
      LEFT JOIN users approver ON approver.id = r.approved_by
      WHERE r.requested_by = ?
      ORDER BY r.created_at DESC
    `,
    [userId]
  );
}

async function findRequestById(requestId) {
  const rows = await query(
    'SELECT id, requested_by, status FROM requests WHERE id = ? LIMIT 1',
    [requestId]
  );
  return rows[0] || null;
}

async function updateRequestReview({ requestId, status, approvedBy, managerComment }) {
  const result = await query(
    `
      UPDATE requests
      SET status = ?, approved_by = ?, manager_comment = ?, commented_at = NOW(), updated_at = NOW()
      WHERE id = ? AND status = 'PENDING'
    `,
    [status, approvedBy, managerComment || null, requestId]
  );

  return result.affectedRows || 0;
}

async function getRequestDetailById(requestId) {
  const rows = await query(
    `
      SELECT
        r.id,
        r.title,
        r.description,
        r.request_type,
        r.status,
        r.requested_by,
        r.approved_by,
        r.manager_comment,
        r.commented_at,
        r.created_at,
        r.updated_at,
        r.leave_from,
        r.leave_to
      FROM requests r
      WHERE r.id = ?
      LIMIT 1
    `,
    [requestId]
  );
  return rows[0] || null;
}

async function createRequest({ title, description, requestType, requestedBy, leaveFrom, leaveTo }) {
  const result = await query(
    `
      INSERT INTO requests
        (title, description, request_type, status, requested_by, leave_from, leave_to, created_at, updated_at)
      VALUES
        (?, ?, ?, 'PENDING', ?, ?, ?, NOW(), NOW())
    `,
    [title, description, requestType, requestedBy, leaveFrom, leaveTo]
  );

  return result.insertId;
}

module.exports = {
  getPendingTeamRequestsByRequestedByIds,
  getMyRequests,
  findRequestById,
  updateRequestReview,
  getRequestDetailById,
  createRequest
};
