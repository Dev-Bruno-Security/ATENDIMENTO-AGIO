const pool = require('../config/database');
const { redisClient } = require('../config/redis');
const logger = require('../config/logger');

class RelatorioController {
  static async resumo(req, res) {
    try {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const [
        solicitacoesHoje,
        statusMaqueiros
      ] = await Promise.all([
        pool.query(
          'SELECT status, COUNT(*) as total FROM solicitacoes WHERE criada_em >= $1 GROUP BY status',
          [hoje]
        ),
        pool.query(
          'SELECT disponivel, COUNT(*) as total FROM usuarios WHERE tipo = $1 GROUP BY disponivel',
          ['maqueiro']
        )
      ]);

      const resumo = {
        total: 0,
        pendentes: 0,
        em_andamento: 0,
        concluidas: 0,
        maqueiros_disponiveis: 0,
        maqueiros_ocupados: 0
      };

      solicitacoesHoje.rows.forEach(row => {
        resumo.total += parseInt(row.total);
        switch (row.status) {
          case 'pendente':
            resumo.pendentes = parseInt(row.total);
            break;
          case 'em_andamento':
            resumo.em_andamento = parseInt(row.total);
            break;
          case 'concluida':
            resumo.concluidas = parseInt(row.total);
            break;
        }
      });

      statusMaqueiros.rows.forEach(row => {
        if (row.disponivel) {
          resumo.maqueiros_disponiveis = parseInt(row.total);
        } else {
          resumo.maqueiros_ocupados = parseInt(row.total);
        }
      });

      await redisClient.set('relatorios:resumo', JSON.stringify(resumo), {
        EX: 300
      });

      res.json(resumo);
    } catch (error) {
      logger.error('Erro ao gerar relatório:', error);
      res.status(500).json({ error: 'Erro ao gerar relatório' });
    }
  }

  static async statusMaqueiros(req, res) {
    try {
      const { rows } = await pool.query(
        'SELECT * FROM usuarios WHERE tipo = $1',
        ['maqueiro']
      );

      const maqueirosStatus = await Promise.all(rows.map(async (m) => {
        const status = await redisClient.get(`maqueiro:${m.id}:status`);
        return {
          id: m.id,
          matricula: m.matricula,
          nome: m.nome,
          disponivel: m.disponivel,
          localizacao: m.localizacao,
          status: status ? JSON.parse(status) : { status: 'livre' }
        };
      }));

      res.json(maqueirosStatus);
    } catch (error) {
      logger.error('Erro ao obter status dos maqueiros:', error);
      res.status(500).json({ error: 'Erro ao obter status dos maqueiros' });
    }
  }
}

module.exports = RelatorioController;