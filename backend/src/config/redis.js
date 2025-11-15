const Redis = require('redis');
const logger = require('./logger');

const redisClient = Redis.createClient({
  url: process.env.REDIS_URL
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));

const connectRedis = async () => {
  try {
    await redisClient.connect();
    logger.info('Conexão com Redis estabelecida');
  } catch (error) {
    logger.error('Erro ao conectar com Redis:', error);
    process.exit(1);
  }
};

module.exports = { redisClient, connectRedis };