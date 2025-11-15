const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { redisClient } = require('../config/redis');
const logger = require('../config/logger');

class AuthController {
  static async login(req, res) {
    try {
      const { matricula, senha } = req.body;

      const { rows } = await pool.query(
        'SELECT * FROM usuarios WHERE matricula = $1',
        [matricula]
      );

      if (rows.length === 0) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const user = rows[0];
      const senhaValida = await bcrypt.compare(senha, user.senha);
      
      if (!senhaValida) {
        return res.status(401).json({ error: 'Credenciais inválidas' });
      }

      const token = jwt.sign(
        { 
          id: user.id, 
          matricula: user.matricula, 
          tipo: user.tipo,
          nome: user.nome 
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      await redisClient.set(`user:${user.id}:token`, token, {
        EX: 8 * 60 * 60
      });

      res.json({
        token,
        user: {
          id: user.id,
          matricula: user.matricula,
          nome: user.nome,
          tipo: user.tipo,
          setor: user.setor
        }
      });
    } catch (error) {
      logger.error('Erro no login:', error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
}

module.exports = AuthController;