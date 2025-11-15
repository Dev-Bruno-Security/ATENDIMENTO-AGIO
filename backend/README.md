# Backend - Sistema Ágio

Este backend utiliza Node.js, Express, PostgreSQL e Redis. Veja instruções completas no README principal.

## Principais comandos

```bash
npm install      # Instala dependências
npm run dev      # Inicia em modo desenvolvimento
npm start        # Inicia em produção
npm test         # Executa testes
```

## Variáveis de ambiente
Veja `.env.example` para configuração.

## Banco de dados
- PostgreSQL
- Script de inicialização: `../db/init.sql`

## Docker
Este backend pode ser executado via Docker ou Docker Compose.

## Estrutura sugerida
```
backend/
├── server.js
├── package.json
├── Dockerfile
├── .env.example
└── README.md
```
