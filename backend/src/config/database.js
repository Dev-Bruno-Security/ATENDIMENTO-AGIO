const { Pool } = require('pg');
const logger = require('./logger');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Teste inicial de conexão
pool.query('SELECT NOW()', (err) => {
  if (err) {
    logger.error('Erro na conexão com o banco de dados:', err);
    process.exit(1);
  }
  logger.info('Conexão com o banco de dados estabelecida');
});

module.exports = pool;