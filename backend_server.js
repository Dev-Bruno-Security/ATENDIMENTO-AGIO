const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const WebSocket = require('ws');
const http = require('http');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(cors());
app.use(express.json());

// Configurações
const JWT_SECRET = process.env.JWT_SECRET || 'agio_secret_key';
const PORT = process.env.PORT || 3001;

// Simulação de banco de dados em memória
let users = [
  {
    id: 'user1',
    matricula: '12345',
    nome: 'João Enfermeiro',
    tipo: 'enfermeiro',
    senha: '$2a$10$9Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1O', // senha: 123456
    setor: 'UTI'
  },
  {
    id: 'user2',
    matricula: '67890',
    nome: 'Maria Maqueiro',
    tipo: 'maqueiro',
    senha: '$2a$10$9Z1Z1Z1Z1Z1Z1Z1Z1Z1Z1O', // senha: 123456
    disponivel: true,
    localizacao: 'Andar 1'
  }
];

let solicitacoes = [];
let maqueirosStatus = new Map();

// WebSocket connections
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
  static atribuirMaqueiro(solicitacao) {
    const maqueirosDisponiveis = users.filter(user => 
      user.tipo === 'maqueiro' && user.disponivel === true
    );

    if (maqueirosDisponiveis.length === 0) {
      return null;
    }

    // Algoritmo simples: escolhe o primeiro disponível
    // Em uma implementação real, consideraria localização, urgência, etc.
    const maqueiro = maqueirosDisponiveis[0];
    
    // Marca como ocupado
    maqueiro.disponivel = false;
    maqueirosStatus.set(maqueiro.id, {
      status: 'ocupado',
      solicitacaoId: solicitacao.id,
      timestamp: new Date()
    });

    return maqueiro;
  }

  static liberarMaqueiro(maqueirosId) {
    const maqueiro = users.find(u => u.id === maqueirosId);
    if (maqueiro) {
      maqueiro.disponivel = true;
      maqueirosStatus.delete(maqueirosId);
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
      console.error('Erro ao processar mensagem WebSocket:', err);
    }
  });

  ws.on('close', () => {
    // Remove conexão quando cliente desconecta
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

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { matricula, senha } = req.body;

    const user = users.find(u => u.matricula === matricula);
    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    // Verifica senha (simulação - em produção usar bcrypt.compare)
    const senhaValida = senha === '123456'; // Simplificado para demo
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
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Criar solicitação
app.post('/api/solicitacao', authenticateToken, (req, res) => {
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

    const solicitacao = {
      id: uuidv4(),
      enfermeiro: {
        id: req.user.id,
        matricula: req.user.matricula,
        nome: req.user.nome
      },
      paciente,
      situacao,
      recursos,
      urgencia,
      localOrigem,
      localDestino,
      status: 'pendente',
      criadaEm: new Date(),
      maqueiro: null
    };

    // Tentar atribuir maqueiro automaticamente
    const maqueiro = AssignmentEngine.atribuirMaqueiro(solicitacao);
    
    if (maqueiro) {
      solicitacao.maqueiro = {
        id: maqueiro.id,
        matricula: maqueiro.matricula,
        nome: maqueiro.nome
      };
      solicitacao.status = 'atribuida';
      solicitacao.atribuidaEm = new Date();

      // Notificar maqueiro
      notificarUsuario(maqueiro.id, {
        type: 'nova_solicitacao',
        solicitacao
      });
    }

    solicitacoes.push(solicitacao);

    res.status(201).json(solicitacao);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar solicitação' });
  }
});

// Listar solicitações
app.get('/api/solicitacoes', authenticateToken, (req, res) => {
  try {
    let filteredSolicitacoes = solicitacoes;

    // Filtrar por tipo de usuário
    if (req.user.tipo === 'enfermeiro') {
      filteredSolicitacoes = solicitacoes.filter(s => s.enfermeiro.id === req.user.id);
    } else if (req.user.tipo === 'maqueiro') {
      filteredSolicitacoes = solicitacoes.filter(s => 
        s.maqueiro && s.maqueiro.id === req.user.id
      );
    }

    res.json(filteredSolicitacoes.sort((a, b) => new Date(b.criadaEm) - new Date(a.criadaEm)));
  } catch (error) {
    res.status(500).json({ error: 'Erro ao listar solicitações' });
  }
});

// Aceitar solicitação (maqueiro)
app.post('/api/maqueiro/aceitar', authenticateToken, (req, res) => {
  try {
    if (req.user.tipo !== 'maqueiro') {
      return res.status(403).json({ error: 'Apenas maqueiros podem aceitar solicitações' });
    }

    const { solicitacaoId } = req.body;
    const solicitacao = solicitacoes.find(s => s.id === solicitacaoId);

    if (!solicitacao) {
      return res.status(404).json({ error: 'Solicitação não encontrada' });
    }

    if (solicitacao.status !== 'atribuida') {
      return res.status(400).json({ error: 'Solicitação não pode ser aceita' });
    }

    solicitacao.status = 'em_andamento';
    solicitacao.aceitaEm = new Date();

    // Notificar enfermeiro
    notificarUsuario(solicitacao.enfermeiro.id, {
      type: 'solicitacao_aceita',
      solicitacao
    });

    res.json(solicitacao);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao aceitar solicitação' });
  }
});

// Finalizar solicitação
app.patch('/api/solicitacao/:id/finalizar', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const solicitacao = solicitacoes.find(s => s.id === id);

    if (!solicitacao) {
      return res.status(404).json({ error: 'Solicitação não encontrada' });
    }

    // Verificar permissões
    if (req.user.tipo === 'maqueiro' && solicitacao.maqueiro.id !== req.user.id) {
      return res.status(403).json({ error: 'Sem permissão para finalizar esta solicitação' });
    }

    solicitacao.status = 'concluida';
    solicitacao.finalizadaEm = new Date();

    // Liberar maqueiro
    if (solicitacao.maqueiro) {
      AssignmentEngine.liberarMaqueiro(solicitacao.maqueiro.id);
    }

    // Notificar enfermeiro
    notificarUsuario(solicitacao.enfermeiro.id, {
      type: 'solicitacao_finalizada',
      solicitacao
    });

    res.json(solicitacao);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao finalizar solicitação' });
  }
});

// Status dos maqueiros
app.get('/api/status/maqueiros', authenticateToken, (req, res) => {
  try {
    const maqueiros = users
      .filter(u => u.tipo === 'maqueiro')
      .map(m => ({
        id: m.id,
        matricula: m.matricula,
        nome: m.nome,
        disponivel: m.disponivel,
        localizacao: m.localizacao,
        status: maqueirosStatus.get(m.id) || { status: 'livre' }
      }));

    res.json(maqueiros);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao obter status dos maqueiros' });
  }
});

// Relatórios básicos
app.get('/api/relatorios/resumo', authenticateToken, (req, res) => {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const solicitacoesHoje = solicitacoes.filter(s => 
      new Date(s.criadaEm) >= hoje
    );

    const resumo = {
      total: solicitacoesHoje.length,
      pendentes: solicitacoesHoje.filter(s => s.status === 'pendente').length,
      em_andamento: solicitacoesHoje.filter(s => s.status === 'em_andamento').length,
      concluidas: solicitacoesHoje.filter(s => s.status === 'concluida').length,
      maqueiros_disponiveis: users.filter(u => u.tipo === 'maqueiro' && u.disponivel).length,
      maqueiros_ocupados: users.filter(u => u.tipo === 'maqueiro' && !u.disponivel).length
    };

    res.json(resumo);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
});

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`WebSocket disponível na mesma porta`);
});