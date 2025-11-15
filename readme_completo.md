# Sistema Ágio - Atendimento Hospitalar

Sistema digital para otimizar a comunicação entre enfermeiros e maqueiros, eliminando o uso de rádios e criando um fluxo estruturado de solicitações de transporte hospitalar.

## 📋 Sumário

- [Características](#características)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Uso](#uso)
- [API Endpoints](#api-endpoints)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Deployment](#deployment)
- [Testes](#testes)
- [Contribuição](#contribuição)

## ✨ Características

### Funcionalidades Principais
- ✅ **Autenticação segura** com JWT e middleware de segurança
- ✅ **Criação de solicitações** estruturada para enfermeiros
- ✅ **Atribuição automática** de maqueiros disponíveis
- ✅ **Notificações em tempo real** via WebSocket
- ✅ **Dashboard diferenciado** por tipo de usuário
- ✅ **Sistema de relatórios** com métricas operacionais
- ✅ **Logs de auditoria** para compliance
- ✅ **Rate limiting** para segurança
- ✅ **Interface responsiva** para dispositivos móveis

### Benefícios
- 🔇 **Eliminação do ruído** causado por rádios
- 📊 **Rastreabilidade completa** das solicitações
- ⚡ **Resposta mais rápida** com atribuição automática
- 📱 **Acesso em qualquer dispositivo**
- 📈 **Métricas para gestão** hospitalar

## 🛠 Tecnologias

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **PostgreSQL** - Banco de dados relacional
- **Redis** - Cache e sessões
- **WebSocket** - Comunicação em tempo real
- **JWT** - Autenticação
- **Helmet** - Segurança HTTP
- **Bcrypt** - Hash de senhas

### Frontend
- **React** - Biblioteca JavaScript
- **Tailwind CSS** - Framework CSS
- **Lucide React** - Ícones
- **WebSocket Client** - Notificações

### DevOps
- **Docker** - Containerização
- **Nginx** - Proxy reverso
- **Docker Compose** - Orquestração

## 📋 Pré-requisitos

- Node.js 16+
- PostgreSQL 13+
- Redis 6+
- Docker (opcional)

## 🚀 Instalação

### Método 1: Docker Compose (Recomendado)

```bash
# Clonar repositório
git clone https://github.com/seu-usuario/sistema-agio.git
cd sistema-agio

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas configurações

# Subir todos os serviços
docker-compose up -d

# Verificar logs
docker-compose logs -f
```

### Método 2: Instalação Manual

#### Backend

```bash
# Navegar para pasta do backend
cd backend

# Instalar dependências
npm install

# Configurar banco de dados
createdb sistema_agio
psql sistema_agio < init.sql

# Configurar variáveis de ambiente
cp .env.example .env

# Iniciar servidor de desenvolvimento
npm run dev
```

#### Frontend

```bash
# Navegar para pasta do frontend
cd frontend

# Instalar dependências
npm install

# Iniciar aplicação
npm start
```

## 💻 Uso

### Credenciais de Teste

| Usuário | Matrícula | Senha | Tipo |
|---------|-----------|-------|------|
| João Enfermeiro | 12345 | 123456 | Enfermeiro |
| Maria Maqueiro | 67890 | 123456 | Maqueiro |

### Fluxo de Uso

1. **Login**: Usuário faz login com matrícula e senha
2. **Solicitação**: Enfermeiro cria solicitação de transporte
3. **Atribuição**: Sistema atribui automaticamente maqueiro disponível
4. **Notificação**: Maqueiro recebe notificação em tempo real
5. **Aceite**: Maqueiro aceita a solicitação
6. **Execução**: Transporte é realizado
7. **Finalização**: Solicitação é marcada como concluída

## 🔌 API Endpoints

### Autenticação
```http
POST /api/auth/login
Content-Type: application/json

{
  "matricula": "12345",
  "senha": "123456"
}
```

### Solicitações
```http
# Criar solicitação (Enfermeiro)
POST /api/solicitacao
Authorization: Bearer {token}
Content-Type: application/json

{
  "paciente": "João Silva",
  "situacao": "Paciente necessita ir ao raio-x",
  "urgencia": "normal",
  "localOrigem": "UTI",
  "localDestino": "Radiologia",
  "recursos": "Cadeira de rodas"
}

# Listar solicitações
GET /api/solicitacoes
Authorization: Bearer {token}

# Aceitar solicitação (Maqueiro)
POST /api/maqueiro/aceitar
Authorization: Bearer {token}
Content-Type: application/json

{
  "solicitacaoId": "uuid-da-solicitacao"
}

# Finalizar solicitação
PATCH /api/solicitacao/{id}/finalizar
Authorization: Bearer {token}
```

### Relatórios
```http
GET /api/relatorios/resumo
Authorization: Bearer {token}
```

## 📁 Estrutura do Projeto

```
sistema-agio/
├── backend/
│   ├── server.js              # Servidor principal
│   ├── package.json           # Dependências backend
│   ├── Dockerfile            # Container backend
│   └── init.sql              # Schema do banco
├── frontend/
│   ├── src/
│   │   ├── App.js            # Componente principal
│   │   └── index.js          # Entry point
│   ├── package.json          # Dependências frontend
│   ├── Dockerfile           # Container frontend
│   └── nginx.conf           # Configuração nginx
├── docker-compose.yml       # Orquestração
├── .env.example            # Variáveis de ambiente
└── README.md              # Documentação
```

## 🚀 Deployment

### Produção com Docker

```bash
# Build das imagens
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d

# Verificar status
docker-compose ps
```

### Variáveis de Ambiente Importantes

```bash
# Produção
NODE_ENV=production
JWT_SECRET=seu_secret_super_seguro
DATABASE_URL=postgresql://user:pass@host:5432/db

# SSL (opcional)
SSL_CERT_PATH=/path/to/cert.pem
SSL_KEY_PATH=/path/to/key.pem
```

## 🧪 Testes

### Backend
```bash
cd backend
npm test                    # Testes unitários
npm run test:integration   # Testes de integração
npm run test:coverage     # Coverage
```

### Frontend
```bash
cd frontend
npm test                  # Testes React
npm run test:e2e         # Testes E2E
```

## 📊 Monitoramento

### Health Check
```http
GET /health

Response:
{
  "status": "OK",
  "timestamp": "2024-01-01T10:00:00Z",
  "uptime": 3600,
  "version": "1.0.0"
}
```

### Métricas
- Tempo de resposta das APIs
- Conexões WebSocket ativas
- Solicitações por minuto
- Taxa de conclusão
- Tempo médio de atendimento

## 🔒 Segurança

### Medidas Implementadas
- **Rate Limiting**: Proteção contra ataques DDoS
- **Helmet**: Headers de segurança HTTP
- **JWT**: Autenticação stateless
- **Validação**: Sanitização de inputs
- **Logs**: Auditoria completa
- **CORS**: Controle de origem
- **HTTPS**: Comunicação criptografada

### Compliance
- Logs de auditoria para todas as ações
- Controle de acesso baseado em roles
- Proteção de dados sensíveis
- Backup automatizado

## 🎯 Roadmap

### Versão 2.0
- [ ] App mobile nativo
- [ ] Integração com prontuário eletrônico
- [ ] IA para otimização de rotas
- [ ] Dashboard analytics avançado
- [ ] Notificações push
- [ ] Sistema de avaliação

### Versão 2.1
- [ ] Multi-hospitais
- [ ] API pública
- [ ] Integrações terceiros
- [ ] Módulo de equipamentos

## 🐛 Troubleshooting

### Problemas Comuns

**Erro de conexão WebSocket**
```bash
# Verificar se WebSocket está habilitado
curl -I -N \
  -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  http://localhost:3001
```

**Banco não conecta**
```bash
# Verificar status do PostgreSQL
docker-compose logs postgres

# Testar conexão
psql -h localhost -p 5432 -U agio_user -d sistema_agio
```

**Frontend não carrega**
```bash
# Verificar build
npm run build

# Verificar proxy
curl http://localhost:3000/api/health
```

## 📞 Suporte

- **Email**: suporte@sistemagio.com
- **Documentação**: https://docs.sistemagio.com
- **Issues**: https://github.com/seu-usuario/sistema-agio/issues

## 📄 Licença

Este projeto está licenciado sob a MIT License - veja o arquivo [LICENSE](LICENSE) para detalhes.

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

### Guidelines de Contribuição
- Seguir padrões de código (ESLint)
- Escrever testes para novas features
- Documentar mudanças no README
- Manter commits semânticos

---

**Sistema Ágio** - Transformando o atendimento hospitalar através da tecnologia. 🏥✨