import React, { useState, useEffect } from 'react';

const API_BASE = 'http://localhost:3001/api';
export const AppContext = React.createContext();

export const useApp = () => {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [notifications, setNotifications] = useState([]);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    if (user && token) {
      const websocket = new WebSocket('ws://localhost:3001');
      websocket.onopen = () => {
        websocket.send(JSON.stringify({ type: 'register', userId: user.id }));
      };
      websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setNotifications(prev => [...prev, data]);
      };
      setWs(websocket);
      return () => {
        if (websocket.readyState === WebSocket.OPEN) {
          websocket.close();
        }
      };
    }
  }, [user, token]);

  const login = async (matricula, senha) => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula, senha })
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, error: 'Credenciais inválidas' };
      }
    } catch (error) {
      return { success: false, error: 'Erro de conexão' };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    if (ws) ws.close();
  };

  const apiRequest = async (endpoint, options = {}) => {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    });
    if (response.status === 401) {
      logout();
      return null;
    }
    return response.json();
  };

  const value = {
    user,
    token,
    notifications,
    setNotifications,
    login,
    logout,
    apiRequest
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
