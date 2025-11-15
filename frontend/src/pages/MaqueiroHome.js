import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Bell, LogOut, CheckCircle, XCircle } from 'lucide-react';

const MaqueiroHome = () => {
  const navigate = useNavigate();
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [posicaoAtual, setPosicaoAtual] = useState('');
  const [disponivel, setDisponivel] = useState(true);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    // Verificar autenticação
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.tipo !== 'maqueiro') {
      navigate('/');
      return;
    }

    // Carregar solicitações
    carregarSolicitacoes();

    // Conectar ao WebSocket
    const ws = new WebSocket('ws://localhost:3001');
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'SOLICITACAO_UPDATE') {
        carregarSolicitacoes();
      }
      if (data.type === 'NOTIFICATION') {
        setNotifications(prev => [...prev, data.message]);
      }
    };

    return () => ws.close();
  }, [navigate]);

  const carregarSolicitacoes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/solicitacoes/disponiveis', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setSolicitacoes(data);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    }
  };

  const atualizarPosicao = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:3001/api/maqueiros/posicao', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ localizacao: posicaoAtual }),
      });
    } catch (error) {
      console.error('Erro ao atualizar posição:', error);
    }
  };

  const atualizarDisponibilidade = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch('http://localhost:3001/api/maqueiros/disponibilidade', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ disponivel: !disponivel }),
      });
      setDisponivel(!disponivel);
    } catch (error) {
      console.error('Erro ao atualizar disponibilidade:', error);
    }
  };

  const aceitarSolicitacao = async (solicitacaoId) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:3001/api/solicitacoes/${solicitacaoId}/aceitar`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      carregarSolicitacoes();
    } catch (error) {
      console.error('Erro ao aceitar solicitação:', error);
    }
  };

  const finalizarSolicitacao = async (solicitacaoId) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:3001/api/solicitacoes/${solicitacaoId}/finalizar`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      carregarSolicitacoes();
    } catch (error) {
      console.error('Erro ao finalizar solicitação:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Painel do Maqueiro</h1>
          <div className="flex items-center space-x-4">
            <button className="p-2 relative">
              <Bell className="h-6 w-6 text-gray-600" />
              {notifications.length > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>
            <button onClick={handleLogout} className="p-2">
              <LogOut className="h-6 w-6 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* Status Bar */}
        <div className="bg-white shadow rounded-lg mb-6 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <MapPin className="h-6 w-6 text-gray-500" />
              <input
                type="text"
                value={posicaoAtual}
                onChange={(e) => setPosicaoAtual(e.target.value)}
                onBlur={atualizarPosicao}
                placeholder="Sua localização atual"
                className="border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={atualizarDisponibilidade}
              className={`px-4 py-2 rounded-lg ${
                disponivel
                  ? 'bg-green-500 hover:bg-green-600'
                  : 'bg-red-500 hover:bg-red-600'
              } text-white`}
            >
              {disponivel ? 'Disponível' : 'Indisponível'}
            </button>
          </div>
        </div>

        {/* Lista de Solicitações */}
        <div className="bg-white shadow rounded-lg">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4">Solicitações Disponíveis</h2>
            <div className="space-y-4">
              {solicitacoes.map((solicitacao) => (
                <div
                  key={solicitacao.id}
                  className="border rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-semibold">{solicitacao.paciente}</h3>
                      <p className="text-sm text-gray-600">
                        {solicitacao.local_origem} → {solicitacao.local_destino}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${
                        solicitacao.urgencia === 'alta'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {solicitacao.urgencia}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">{solicitacao.situacao}</p>
                  {solicitacao.recursos && (
                    <p className="text-sm bg-yellow-50 p-2 rounded mb-4">
                      <strong>Recursos necessários:</strong> {solicitacao.recursos}
                    </p>
                  )}
                  <div className="flex justify-end space-x-2">
                    {solicitacao.status === 'pendente' ? (
                      <button
                        onClick={() => aceitarSolicitacao(solicitacao.id)}
                        className="flex items-center px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Aceitar
                      </button>
                    ) : (
                      <button
                        onClick={() => finalizarSolicitacao(solicitacao.id)}
                        className="flex items-center px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Finalizar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MaqueiroHome;