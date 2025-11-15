require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');

const logger = require('./config/logger');
const { connectRedis } = require('./config/redis');
const WebSocketService = require('./services/WebSocketService');

// Rotas
const authRoutes = require('./routes/auth');
const solicitacoesRoutes = require('./routes/solicitacoes');
const relatoriosRoutes = require('./routes/relatorios');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

// Rotas
app.use('/api/auth', authRoutes);
app.use('/api/solicitacoes', solicitacoesRoutes);
app.use('/api/relatorios', relatoriosRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date(),
    version: '1.0.0'
  });
});

// Inicialização
const PORT = process.env.PORT || 3001;

(async () => {
  try {
    await connectRedis();
    
    WebSocketService.initialize(server);
    
    server.listen(PORT, () => {
      logger.info(`Servidor rodando na porta ${PORT}`);
      logger.info('WebSocket disponível na mesma porta');
    });
  } catch (error) {
    logger.error('Erro na inicialização:', error);
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGTERM', async () => {
  try {
    await redisClient.quit();
    await pool.end();
    server.close(() => {
      logger.info('Servidor encerrado com sucesso');
      process.exit(0);
    });
  } catch (error) {
    logger.error('Erro ao encerrar servidor:', error);
    process.exit(1);
  }
});

module.exports = app;