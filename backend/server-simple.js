const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'sistema_agio_secret_key_2025';

// Middleware
app.use(cors());
app.use(express.json());

// "Banco de dados" em memória
const usuarios = [];
const solicitacoes = [];

// Helper para gerar ID único
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Rota de Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date(),
    message: 'Servidor rodando sem banco de dados (modo desenvolvimento)'
  });
});

// Registro de novo usuário
app.post('/api/auth/register', async (req, res) => {
  try {
    const { nome, matricula, senha, tipo, setor, telefone } = req.body;

    console.log('📝 Tentativa de registro:', { nome, matricula, tipo, setor });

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
    const usuarioExistente = usuarios.find(u => u.matricula === matricula);
    if (usuarioExistente) {
      return res.status(409).json({ error: 'Matrícula já cadastrada' });
    }

    // Hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);
    const userId = gerarId();

    // Criar usuário
    const novoUsuario = {
      id: userId,
      nome,
      matricula,
      senha: senhaHash,
      tipo,
      setor: setor || null,
      telefone: telefone || null,
      disponivel: tipo === 'maqueiro',
      criadoEm: new Date()
    };

    usuarios.push(novoUsuario);

    console.log('✅ Usuário cadastrado com sucesso:', matricula);
    console.log('👥 Total de usuários:', usuarios.length);

    res.status(201).json({
      message: 'Usuário cadastrado com sucesso',
      user: {
        id: novoUsuario.id,
        nome: novoUsuario.nome,
        matricula: novoUsuario.matricula,
        tipo: novoUsuario.tipo,
        setor: novoUsuario.setor,
        telefone: novoUsuario.telefone
      }
    });
  } catch (error) {
    console.error('❌ Erro no registro:', error);
    res.status(500).json({ error: 'Erro ao cadastrar usuário' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { matricula, senha } = req.body;

    console.log('🔐 Tentativa de login:', matricula);

    const usuario = usuarios.find(u => u.matricula === matricula);

    if (!usuario) {
      console.log('❌ Usuário não encontrado:', matricula);
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    
    if (!senhaValida) {
      console.log('❌ Senha inválida para:', matricula);
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign(
      { 
        id: usuario.id, 
        matricula: usuario.matricula, 
        tipo: usuario.tipo,
        nome: usuario.nome 
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log('✅ Login bem-sucedido:', matricula);

    res.json({
      token,
      user: {
        id: usuario.id,
        matricula: usuario.matricula,
        nome: usuario.nome,
        tipo: usuario.tipo,
        setor: usuario.setor
      }
    });
  } catch (error) {
    console.error('❌ Erro no login:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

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

// Verificar token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  const usuario = usuarios.find(u => u.id === req.user.id);
  if (!usuario) {
    return res.status(404).json({ error: 'Usuário não encontrado' });
  }

  res.json({
    user: {
      id: usuario.id,
      matricula: usuario.matricula,
      nome: usuario.nome,
      tipo: usuario.tipo,
      setor: usuario.setor
    }
  });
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

    const solicitacaoId = gerarId();
    
    const novaSolicitacao = {
      id: solicitacaoId,
      enfermeiroId: req.user.id,
      paciente,
      situacao,
      recursos,
      urgencia,
      localOrigem,
      localDestino,
      status: 'pendente',
      criadaEm: new Date()
    };

    solicitacoes.push(novaSolicitacao);

    console.log('📋 Nova solicitação criada:', solicitacaoId);

    res.status(201).json(novaSolicitacao);
  } catch (error) {
    console.error('❌ Erro ao criar solicitação:', error);
    res.status(500).json({ error: 'Erro ao criar solicitação' });
  }
});

// Listar solicitações
app.get('/api/solicitacoes', authenticateToken, (req, res) => {
  try {
    let solicitacoesFiltradas = solicitacoes;

    if (req.user.tipo === 'enfermeiro') {
      solicitacoesFiltradas = solicitacoes.filter(s => s.enfermeiroId === req.user.id);
    } else if (req.user.tipo === 'maqueiro') {
      solicitacoesFiltradas = solicitacoes.filter(s => s.maqueiroId === req.user.id);
    }

    res.json(solicitacoesFiltradas);
  } catch (error) {
    console.error('❌ Erro ao listar solicitações:', error);
    res.status(500).json({ error: 'Erro ao listar solicitações' });
  }
});

// Listar usuários cadastrados (para debug)
app.get('/api/debug/usuarios', (req, res) => {
  res.json({
    total: usuarios.length,
    usuarios: usuarios.map(u => ({
      matricula: u.matricula,
      nome: u.nome,
      tipo: u.tipo,
      setor: u.setor
    }))
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log('🚀 ========================================');
  console.log(`🚀 Servidor backend rodando na porta ${PORT}`);
  console.log('🚀 ========================================');
  console.log('📡 API disponível em: http://localhost:3001');
  console.log('💾 Modo: Desenvolvimento (dados em memória)');
  console.log('🔧 Health check: http://localhost:3001/health');
  console.log('🐛 Debug usuarios: http://localhost:3001/api/debug/usuarios');
  console.log('🚀 ========================================');
});
