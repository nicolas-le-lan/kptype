const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAuth, requireAdminApi } = require('../middleware/auth');


router.get('/', requireAuth, adminController.renderAdmin); 
router.post('/api/config', requireAdminApi, adminController.updateConfig);
router.post('/api/reset-leaderboard', requireAdminApi, adminController.resetLeaderboard);

module.exports = router;