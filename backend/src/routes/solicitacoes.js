const express = require('express');
const SolicitacaoController = require('../controllers/SolicitacaoController');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.post('/', SolicitacaoController.criar);
router.get('/', SolicitacaoController.listar);
router.post('/aceitar', SolicitacaoController.aceitar);
router.patch('/:id/finalizar', SolicitacaoController.finalizar);

module.exports = router;