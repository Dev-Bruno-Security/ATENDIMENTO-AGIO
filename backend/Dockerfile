# Dockerfile para Backend Node.js
FROM node:18-alpine

# Instalar dependências necessárias
RUN apk add --no-cache bash netcat-openbsd

WORKDIR /app

# Copiar wait-for-it script
COPY wait-for-it.sh /wait-for-it.sh
RUN chmod +x /wait-for-it.sh

# Instalar dependências
COPY package*.json ./
RUN npm install --production

# Copiar código fonte
COPY . .

EXPOSE 3001

# Esperar pelos serviços e iniciar a aplicação
CMD ["/bin/bash", "-c", "/wait-for-it.sh postgres:5432 -- /wait-for-it.sh redis:6379 -- node server.js"]
