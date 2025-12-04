const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');
const { requireAuth } = require('../middleware/auth');

router.get('/', gameController.renderGame);
router.get('/scoreboard', gameController.renderScoreboard);
router.get('/result', requireAuth, gameController.renderResult);

module.exports = router;