const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const AssignmentEngine = require('../services/AssignmentEngine');
const logger = require('../config/logger');
const WebSocketService = require('../services/WebSocketService');

class SolicitacaoController {
  static async criar(req, res) {
    try {
      if (req.user.tipo !== 'enfermeiro') {
        return res.status(403).json({ error: 'Apenas enfermeiros podem criar solicitações' });
      }

      const {
        paciente,
        situacao,
        recursos,
        urgencia,
        localOrigem,
        localDestino
      } = req.body;

      const solicitacaoId = uuidv4();
      
      const { rows } = await pool.query(
        `INSERT INTO solicitacoes (
          id, enfermeiro_id, paciente, situacao, recursos,
          urgencia, local_origem, local_destino, status, criada_em
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          solicitacaoId,
          req.user.id,
          paciente,
          situacao,
          recursos,
          urgencia,
          localOrigem,
          localDestino,
          'pendente',
          new Date()
        ]
      );

      const solicitacao = rows[0];
      const maqueiro = await AssignmentEngine.atribuirMaqueiro(solicitacao);
      
      if (maqueiro) {
        await pool.query(
          'UPDATE solicitacoes SET status = $1, maqueiro_id = $2, atribuida_em = $3 WHERE id = $4',
          ['atribuida', maqueiro.id, new Date(), solicitacao.id]
        );

        solicitacao.status = 'atribuida';
        solicitacao.maqueiro = {
          id: maqueiro.id,
          matricula: maqueiro.matricula,
          nome: maqueiro.nome
        };

        WebSocketService.notificarUsuario(maqueiro.id, {
          type: 'nova_solicitacao',
          solicitacao
        });
      }

      res.status(201).json(solicitacao);
    } catch (error) {
      logger.error('Erro ao criar solicitação:', error);
      res.status(500).json({ error: 'Erro ao criar solicitação' });
    }
  }

  static async listar(req, res) {
    try {
      let query = `
        SELECT s.*, 
          e.nome as enfermeiro_nome, e.matricula as enfermeiro_matricula,
          m.nome as maqueiro_nome, m.matricula as maqueiro_matricula
        FROM solicitacoes s
        LEFT JOIN usuarios e ON s.enfermeiro_id = e.id
        LEFT JOIN usuarios m ON s.maqueiro_id = m.id
      `;

      const params = [];
      if (req.user.tipo === 'enfermeiro') {
        query += ' WHERE s.enfermeiro_id = $1';
        params.push(req.user.id);
      } else if (req.user.tipo === 'maqueiro') {
        query += ' WHERE s.maqueiro_id = $1';
        params.push(req.user.id);
      }

      query += ' ORDER BY s.criada_em DESC';

      const { rows } = await pool.query(query, params);

      const solicitacoes = rows.map(row => ({
        id: row.id,
        enfermeiro: {
          id: row.enfermeiro_id,
          nome: row.enfermeiro_nome,
          matricula: row.enfermeiro_matricula
        },
        maqueiro: row.maqueiro_id ? {
          id: row.maqueiro_id,
          nome: row.maqueiro_nome,
          matricula: row.maqueiro_matricula
        } : null,
        paciente: row.paciente,
        situacao: row.situacao,
        recursos: row.recursos,
        urgencia: row.urgencia,
        localOrigem: row.local_origem,
        localDestino: row.local_destino,
        status: row.status,
        criadaEm: row.criada_em,
        atribuidaEm: row.atribuida_em,
        aceitaEm: row.aceita_em,
        finalizadaEm: row.finalizada_em
      }));

      res.json(solicitacoes);
    } catch (error) {
      logger.error('Erro ao listar solicitações:', error);
      res.status(500).json({ error: 'Erro ao listar solicitações' });
    }
  }

  static async aceitar(req, res) {
    try {
      if (req.user.tipo !== 'maqueiro') {
        return res.status(403).json({ error: 'Apenas maqueiros podem aceitar solicitações' });
      }

      const { solicitacaoId } = req.body;

      const { rows } = await pool.query(
        'SELECT * FROM solicitacoes WHERE id = $1',
        [solicitacaoId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Solicitação não encontrada' });
      }

      const solicitacao = rows[0];

      if (solicitacao.status !== 'atribuida') {
        return res.status(400).json({ error: 'Solicitação não pode ser aceita' });
      }

      await pool.query(
        'UPDATE solicitacoes SET status = $1, aceita_em = $2 WHERE id = $3',
        ['em_andamento', new Date(), solicitacaoId]
      );

      WebSocketService.notificarUsuario(solicitacao.enfermeiro_id, {
        type: 'solicitacao_aceita',
        solicitacao: { ...solicitacao, status: 'em_andamento' }
      });

      res.json({ ...solicitacao, status: 'em_andamento' });
    } catch (error) {
      logger.error('Erro ao aceitar solicitação:', error);
      res.status(500).json({ error: 'Erro ao aceitar solicitação' });
    }
  }

  static async finalizar(req, res) {
    try {
      const { id } = req.params;

      const { rows } = await pool.query(
        'SELECT * FROM solicitacoes WHERE id = $1',
        [id]
      );

      if (rows.length === 0) {
        return res.status(404).json({ error: 'Solicitação não encontrada' });
      }

      const solicitacao = rows[0];

      if (req.user.tipo === 'maqueiro' && solicitacao.maqueiro_id !== req.user.id) {
        return res.status(403).json({ error: 'Sem permissão para finalizar esta solicitação' });
      }

      await pool.query(
        'UPDATE solicitacoes SET status = $1, finalizada_em = $2 WHERE id = $3',
        ['concluida', new Date(), id]
      );

      if (solicitacao.maqueiro_id) {
        await AssignmentEngine.liberarMaqueiro(solicitacao.maqueiro_id);
      }

      WebSocketService.notificarUsuario(solicitacao.enfermeiro_id, {
        type: 'solicitacao_finalizada',
        solicitacao: { ...solicitacao, status: 'concluida' }
      });

      res.json({ ...solicitacao, status: 'concluida' });
    } catch (error) {
      logger.error('Erro ao finalizar solicitação:', error);
      res.status(500).json({ error: 'Erro ao finalizar solicitação' });
    }
  }
}

module.exports = SolicitacaoController;