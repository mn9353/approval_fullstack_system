const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');

router.get('/', requestController.health);

router.post('/team-requests', requestController.getTeamRequestsFromBody);
router.get('/team-requests/:userId', requestController.getTeamRequestsFromParam);

router.post('/my-requests', requestController.getMyRequestsFromBody);
router.get('/my-requests/:userId', requestController.getMyRequestsFromParam);

router.post('/create', requestController.createRequest);
router.post('/review-request', requestController.reviewRequest);

module.exports = router;
