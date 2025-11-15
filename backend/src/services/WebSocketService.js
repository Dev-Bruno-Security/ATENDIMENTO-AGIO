const WebSocket = require('ws');
const logger = require('../config/logger');

class WebSocketService {
  static wsConnections = new Map();
  static wss = null;

  static initialize(server) {
    this.wss = new WebSocket.Server({ server });

    this.wss.on('connection', (ws) => {
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          if (data.type === 'register') {
            this.wsConnections.set(data.userId, ws);
          }
        } catch (err) {
          logger.error('Erro ao processar mensagem WebSocket:', err);
        }
      });

      ws.on('close', () => {
        for (let [userId, connection] of this.wsConnections) {
          if (connection === ws) {
            this.wsConnections.delete(userId);
            break;
          }
        }
      });
    });
  }

  static notificarUsuario(userId, data) {
    const ws = this.wsConnections.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }
}

module.exports = WebSocketService;