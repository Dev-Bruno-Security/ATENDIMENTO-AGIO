const pool = require('../config/database');
const { redisClient } = require('../config/redis');
const logger = require('../config/logger');

class AssignmentEngine {
  static async atribuirMaqueiro(solicitacao) {
    try {
      const { rows } = await pool.query(
        'SELECT * FROM usuarios WHERE tipo = $1 AND disponivel = true LIMIT 1',
        ['maqueiro']
      );

      if (rows.length === 0) {
        return null;
      }

      const maqueiro = rows[0];
      
      await pool.query(
        'UPDATE usuarios SET disponivel = false WHERE id = $1',
        [maqueiro.id]
      );

      await redisClient.set(`maqueiro:${maqueiro.id}:status`, JSON.stringify({
        status: 'ocupado',
        solicitacaoId: solicitacao.id,
        timestamp: new Date()
      }));

      return maqueiro;
    } catch (error) {
      logger.error('Erro ao atribuir maqueiro:', error);
      return null;
    }
  }

  static async liberarMaqueiro(maqueiroId) {
    try {
      await pool.query(
        'UPDATE usuarios SET disponivel = true WHERE id = $1',
        [maqueiroId]
      );
      await redisClient.del(`maqueiro:${maqueiroId}:status`);
    } catch (error) {
      logger.error('Erro ao liberar maqueiro:', error);
    }
  }
}

module.exports = AssignmentEngine;