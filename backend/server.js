require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const WebSocket = require('ws');
const http = require('http');
const { Pool } = require('pg');
const Redis = require('redis');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const winston = require('winston');

// Configuração do Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Configuração do PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Configuração do Redis
const redisClient = Redis.createClient({
  url: process.env.REDIS_URL
});

redisClient.on('error', (err) => logger.error('Redis Client Error', err));

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(cors());
app.use(express.json());
app.use(helmet());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100 // limite por IP
});
app.use('/api/', limiter);

// Configurações
const JWT_SECRET = process.env.JWT_SECRET;
const PORT = process.env.PORT || 3001;

// Conexões WebSocket
let wsConnections = new Map();

// Middleware de autenticação
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Motor de Atribuição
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
      
      // Marca como ocupado
      await pool.query(
        'UPDATE usuarios SET disponivel = false WHERE id = $1',
        [maqueiro.id]
      );

      // Cache no Redis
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

// WebSocket para notificações em tempo real
wss.on('connection', (ws, req) => {
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === 'register') {
        wsConnections.set(data.userId, ws);
      }
    } catch (err) {
      logger.error('Erro ao processar mensagem WebSocket:', err);
    }
  });

  ws.on('close', () => {
    for (let [userId, connection] of wsConnections) {
      if (connection === ws) {
        wsConnections.delete(userId);
        break;
      }
    }
  });
});

// Função para enviar notificação via WebSocket
function notificarUsuario(userId, data) {
  const ws = wsConnections.get(userId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

// Rotas da API

// Registro de novo usuário
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nome, matricula, senha, tipo, setor, telefone } = req.body;

    // Validações
    if (!nome || !matricula || !senha || !tipo) {
      return res.status(400).json({ error: 'Todos os campos obrigatórios devem ser preenchidos' });
    }

    if (senha.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter no mínimo 6 caracteres' });
    }

    if (!['enfermeiro', 'maqueiro'].includes(tipo)) {
      return res.status(400).json({ error: 'Tipo de usuário inválido' });
    }

    if (tipo === 'enfermeiro' && !setor) {
      return res.status(400).json({ error: 'Setor é obrigatório para enfermeiros' });
    }

    // Verificar se a matrícula já existe
    const { rows: existingUsers } = await pool.query(
      'SELECT id FROM usuarios WHERE matricula = $1',
      [matricula]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({ error: 'Matrícula já cadastrada' });
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);
    const userId = uuidv4();

    // Inserir novo usuário
    const { rows } = await pool.query(
      `INSERT INTO usuarios (
        id, nome, matricula, senha, tipo, setor, telefone, 
        disponivel, criado_em
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, nome, matricula, tipo, setor, telefone`,
      [
        userId,
        nome,
        matricula,
        senhaHash,
        tipo,
        setor || null,
        telefone || null,
        tipo === 'maqueiro', // Maqueiros iniciam como disponíveis
        new Date()
      ]
    );

    const newUser = rows[0];

    logger.info(`Novo usuário cadastrado: ${newUser.matricula} (${newUser.tipo})`);

    res.status(201).json({
      message: 'Usuário cadastrado com sucesso',
      user: {
        id: newUser.id,
        nome: newUser.nome,
        matricula: newUser.matricula,
        tipo: newUser.tipo,
        setor: newUser.setor,
        telefone: newUser.telefone
      }
    });
  } catch (error) {
    logger.error('Erro no registro:', error);
    res.status(500).json({ error: 'Erro ao cadastrar usuário' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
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
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Cache do token no Redis
    await redisClient.set(`user:${user.id}:token`, token, {
      EX: 8 * 60 * 60 // 8 horas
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
});

// Criar solicitação
app.post('/api/solicitacao', authenticateToken, async (req, res) => {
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

    // Tentar atribuir maqueiro automaticamente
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

      // Notificar maqueiro
      notificarUsuario(maqueiro.id, {
        type: 'nova_solicitacao',
        solicitacao
      });
    }

    res.status(201).json(solicitacao);
  } catch (error) {
    logger.error('Erro ao criar solicitação:', error);
    res.status(500).json({ error: 'Erro ao criar solicitação' });
  }
});

// Listar solicitações
app.get('/api/solicitacoes', authenticateToken, async (req, res) => {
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

    // Formatar solicitações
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
});

// Aceitar solicitação (maqueiro)
app.post('/api/maqueiro/aceitar', authenticateToken, async (req, res) => {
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

    // Notificar enfermeiro
    notificarUsuario(solicitacao.enfermeiro_id, {
      type: 'solicitacao_aceita',
      solicitacao: { ...solicitacao, status: 'em_andamento' }
    });

    res.json({ ...solicitacao, status: 'em_andamento' });
  } catch (error) {
    logger.error('Erro ao aceitar solicitação:', error);
    res.status(500).json({ error: 'Erro ao aceitar solicitação' });
  }
});

// Finalizar solicitação
app.patch('/api/solicitacao/:id/finalizar', authenticateToken, async (req, res) => {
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

    // Liberar maqueiro
    if (solicitacao.maqueiro_id) {
      await AssignmentEngine.liberarMaqueiro(solicitacao.maqueiro_id);
    }

    // Notificar enfermeiro
    notificarUsuario(solicitacao.enfermeiro_id, {
      type: 'solicitacao_finalizada',
      solicitacao: { ...solicitacao, status: 'concluida' }
    });

    res.json({ ...solicitacao, status: 'concluida' });
  } catch (error) {
    logger.error('Erro ao finalizar solicitação:', error);
    res.status(500).json({ error: 'Erro ao finalizar solicitação' });
  }
});

// Status dos maqueiros
app.get('/api/status/maqueiros', authenticateToken, async (req, res) => {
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
});

// Relatórios básicos
app.get('/api/relatorios/resumo', authenticateToken, async (req, res) => {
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

    // Cache no Redis
    await redisClient.set('relatorios:resumo', JSON.stringify(resumo), {
      EX: 300 // 5 minutos
    });

    res.json(resumo);
  } catch (error) {
    logger.error('Erro ao gerar relatório:', error);
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
});

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date(),
    version: '1.0.0'
  });
});

// Inicialização
(async () => {
  try {
    await redisClient.connect();
    
    // Teste de conexão com o banco
    await pool.query('SELECT NOW()');
    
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