const express = require('express');
const RelatorioController = require('../controllers/RelatorioController');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/resumo', RelatorioController.resumo);
router.get('/status/maqueiros', RelatorioController.statusMaqueiros);

module.exports = router;