const requestService = require('../services/requestService');

function handleError(res, error) {
  const status = error.status || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'Database error' : error.message,
    ...(status === 500 && error.message ? { error: error.message } : {})
  });
}

function health(req, res) {
  return res.send('Requests route working');
}

function parseHigherHierarchyFlag(queryValue) {
  if (queryValue === undefined || queryValue === null || queryValue === '') {
    return true;
  }

  const normalized = String(queryValue).trim().toLowerCase();
  if (['false', '0', 'no'].includes(normalized)) {
    return false;
  }

  return true;
}

async function getTeamRequestsFromBody(req, res) {
  try {
    const userId = Number(req.body.user_id);
    const higherHierarchy = parseHigherHierarchyFlag(req.query.higherHierarchy);
    const payload = await requestService.getTeamRequests(userId, higherHierarchy);
    return res.status(200).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

async function getTeamRequestsFromParam(req, res) {
  try {
    const userId = Number(req.params.userId);
    const higherHierarchy = parseHigherHierarchyFlag(req.query.higherHierarchy);
    const payload = await requestService.getTeamRequests(userId, higherHierarchy);
    return res.status(200).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

async function getMyRequestsFromBody(req, res) {
  try {
    const userId = Number(req.body.user_id);
    const payload = await requestService.getMyRequests(userId, true);
    return res.status(200).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

async function getMyRequestsFromParam(req, res) {
  try {
    const userId = Number(req.params.userId);
    const payload = await requestService.getMyRequests(userId, false);
    return res.status(200).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

async function createRequest(req, res) {
  try {
    const payload = await requestService.createRequest(req.body || {});
    return res.status(201).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

async function reviewRequest(req, res) {
  try {
    const payload = await requestService.reviewRequest(req.body || {});
    return res.status(200).json(payload);
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  health,
  getTeamRequestsFromBody,
  getTeamRequestsFromParam,
  getMyRequestsFromBody,
  getMyRequestsFromParam,
  createRequest,
  reviewRequest
};
