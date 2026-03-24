const HttpError = require('../utils/httpError');
const userRepository = require('../repositories/userRepository');
const requestRepository = require('../repositories/requestRepository');

const ALLOWED_REQUEST_TYPES = ['LEAVE', 'EXPENSE', 'GENERAL'];

async function getAllReporteeIds(rootUserId, recursive = true) {
  const queue = [rootUserId];
  const visited = new Set([rootUserId]);
  const reporteeIds = [];

  while (queue.length) {
    const managerIds = queue.splice(0, 50);
    const directReports = await userRepository.findDirectActiveReportees(managerIds);

    directReports.forEach((user) => {
      if (!visited.has(user.id)) {
        visited.add(user.id);
        reporteeIds.push(user.id);
        if (recursive) {
          queue.push(user.id);
        }
      }
    });

    if (!recursive) {
      break;
    }
  }

  return reporteeIds;
}

function validatePositiveInt(value, fieldName) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new HttpError(400, `Valid ${fieldName} is required`);
  }
}

async function getTeamRequests(userId, higherHierarchy = true) {
  validatePositiveInt(userId, 'user_id');

  const loginUser = await userRepository.findById(userId);
  if (!loginUser) {
    throw new HttpError(404, 'User not found');
  }

  const reporteeIds = await getAllReporteeIds(userId, higherHierarchy);
  if (!reporteeIds.length) {
    return {
      success: true,
      message: 'No team members found under this user',
      user: {
        id: loginUser.id,
        name: loginUser.name,
        role_id: loginUser.role_id
      },
      higher_hierarchy: higherHierarchy,
      reportee_ids: [],
      total_reportees: 0,
      total_requests: 0,
      requests: []
    };
  }

  const requests = await requestRepository.getPendingTeamRequestsByRequestedByIds(reporteeIds);

  return {
    success: true,
    user: {
      id: loginUser.id,
      name: loginUser.name,
      role_id: loginUser.role_id
    },
    higher_hierarchy: higherHierarchy,
    reportee_ids: reporteeIds,
    total_reportees: reporteeIds.length,
    total_requests: requests.length,
    requests
  };
}

async function getMyRequests(userId, includeUserMeta = false) {
  validatePositiveInt(userId, 'user_id');

  const requests = await requestRepository.getMyRequests(userId);

  if (!includeUserMeta) {
    return {
      success: true,
      user_id: userId,
      total_requests: requests.length,
      requests
    };
  }

  const user = await userRepository.findById(userId);
  if (!user) {
    throw new HttpError(404, 'User not found');
  }

  return {
    success: true,
    user: {
      id: user.id,
      name: user.name,
      role_id: user.role_id,
      is_active: user.is_active
    },
    total_requests: requests.length,
    requests
  };
}

async function createRequest(payload) {
  const userId = Number(payload.user_id);
  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';
  const requestTypeRaw = typeof payload.request_type === 'string' ? payload.request_type.trim() : '';
  const requestType = requestTypeRaw.toUpperCase();

  let leaveFrom = payload.leave_from || null;
  let leaveTo = payload.leave_to || null;

  validatePositiveInt(userId, 'user_id');
  if (!title) throw new HttpError(400, 'title is required');
  if (!description) throw new HttpError(400, 'description is required');
  if (!requestType) throw new HttpError(400, 'request_type is required');
  if (!ALLOWED_REQUEST_TYPES.includes(requestType)) {
    throw new HttpError(400, `request_type must be one of: ${ALLOWED_REQUEST_TYPES.join(', ')}`);
  }

  if (requestType === 'LEAVE') {
    if (!leaveFrom || !leaveTo) {
      throw new HttpError(400, 'leave_from and leave_to are required for LEAVE requests');
    }

    const parsedLeaveFrom = new Date(leaveFrom);
    const parsedLeaveTo = new Date(leaveTo);
    if (Number.isNaN(parsedLeaveFrom.getTime()) || Number.isNaN(parsedLeaveTo.getTime())) {
      throw new HttpError(400, 'leave_from and leave_to must be valid dates (YYYY-MM-DD)');
    }

    if (parsedLeaveFrom > parsedLeaveTo) {
      throw new HttpError(400, 'leave_from cannot be after leave_to');
    }
  } else {
    leaveFrom = null;
    leaveTo = null;
  }

  const user = await userRepository.findById(userId);
  if (!user) {
    throw new HttpError(404, 'User not found');
  }
  if (!user.is_active) {
    throw new HttpError(403, 'Inactive user cannot create requests');
  }

  const requestId = await requestRepository.createRequest({
    title,
    description,
    requestType,
    requestedBy: userId,
    leaveFrom,
    leaveTo
  });

  const request = await requestRepository.getRequestDetailById(requestId);
  return {
    success: true,
    message: 'Request created successfully',
    request
  };
}

async function reviewRequest(payload) {
  const userId = Number(payload.user_id);
  const requestId = Number(payload.request_id);
  const approvedFlag = Number(payload.approved);
  const managerComment = typeof payload.manager_comment === 'string' ? payload.manager_comment.trim() : '';

  validatePositiveInt(userId, 'user_id');
  validatePositiveInt(requestId, 'request_id');
  if (![0, 1].includes(approvedFlag)) {
    throw new HttpError(400, 'approved must be 1 (approve) or 0 (disapprove)');
  }

  const reviewer = await userRepository.findById(userId);
  if (!reviewer) {
    throw new HttpError(404, 'Reviewer user not found');
  }
  if (!reviewer.is_active) {
    throw new HttpError(403, 'Reviewer user is inactive');
  }

  const request = await requestRepository.findRequestById(requestId);
  if (!request) {
    throw new HttpError(404, 'Request not found');
  }
  if (request.status !== 'PENDING') {
    throw new HttpError(400, 'Request already processed');
  }
  if (request.requested_by === userId) {
    throw new HttpError(403, 'You cannot review your own request');
  }

  const reporteeIds = await getAllReporteeIds(userId);
  if (!reporteeIds.includes(request.requested_by)) {
    throw new HttpError(403, 'You are not authorized to review this request');
  }

  const nextStatus = approvedFlag === 1 ? 'APPROVED' : 'DISAPPROVED';
  const updatedCount = await requestRepository.updateRequestReview({
    requestId,
    status: nextStatus,
    approvedBy: userId,
    managerComment
  });

  if (!updatedCount) {
    throw new HttpError(409, 'Request already processed');
  }

  const updatedRequest = await requestRepository.getRequestDetailById(requestId);
  return {
    success: true,
    message: `Request ${nextStatus.toLowerCase()} successfully`,
    request: updatedRequest
  };
}

module.exports = {
  getTeamRequests,
  getMyRequests,
  createRequest,
  reviewRequest
};
