# Frontend - Sistema Ágio

Este frontend utiliza React, Tailwind CSS e Lucide React. Veja instruções completas no README principal.

## Principais comandos

```bash
npm install      # Instala dependências
npm start        # Inicia em modo desenvolvimento
npm run build    # Gera build de produção
npm test         # Executa testes
```

## Docker
Este frontend pode ser executado via Docker ou Docker Compose. O Nginx faz proxy para o backend.

## Estrutura sugerida
```
frontend/
├── src/
│   ├── App.js
│   └── index.js
├── package.json
├── Dockerfile
├── nginx.conf
└── README.md
```
