import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Bell, LogOut, AlertTriangle } from 'lucide-react';

const EnfermeiroHome = () => {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [novaSolicitacao, setNovaSolicitacao] = useState({
    paciente: '',
    situacao: '',
    recursos: '',
    urgencia: 'normal',
    local_origem: '',
    local_destino: '',
  });
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    // Verificar autenticação
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.tipo !== 'enfermeiro') {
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
      const response = await fetch('http://localhost:3001/api/solicitacoes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setSolicitacoes(data);
    } catch (error) {
      console.error('Erro ao carregar solicitações:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3001/api/solicitacoes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(novaSolicitacao),
      });
      if (response.ok) {
        setShowModal(false);
        carregarSolicitacoes();
        setNovaSolicitacao({
          paciente: '',
          situacao: '',
          recursos: '',
          urgencia: 'normal',
          local_origem: '',
          local_destino: '',
        });
      }
    } catch (error) {
      console.error('Erro ao criar solicitação:', error);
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
          <h1 className="text-2xl font-bold text-gray-900">Painel do Enfermeiro</h1>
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
        {/* Botão Nova Solicitação */}
        <div className="mb-6">
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center"
          >
            <Plus className="mr-2" /> Nova Solicitação
          </button>
        </div>

        {/* Lista de Solicitações */}
        <div className="bg-white shadow rounded-lg">
          <div className="p-6">
            <h2 className="text-lg font-semibold mb-4">Solicitações Ativas</h2>
            <div className="space-y-4">
              {solicitacoes.map((solicitacao) => (
                <div
                  key={solicitacao.id}
                  className="border rounded-lg p-4 flex justify-between items-center"
                >
                  <div>
                    <h3 className="font-semibold">{solicitacao.paciente}</h3>
                    <p className="text-sm text-gray-600">
                      {solicitacao.local_origem} → {solicitacao.local_destino}
                    </p>
                    <p className="text-sm text-gray-500">{solicitacao.situacao}</p>
                  </div>
                  <div className="flex items-center">
                    {solicitacao.urgencia === 'alta' && (
                      <AlertTriangle className="text-red-500 mr-2" />
                    )}
                    <span
                      className={`px-3 py-1 rounded-full text-sm ${
                        solicitacao.status === 'pendente'
                          ? 'bg-yellow-100 text-yellow-800'
                          : solicitacao.status === 'em_andamento'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {solicitacao.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Modal Nova Solicitação */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Nova Solicitação</h2>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Paciente
                  </label>
                  <input
                    type="text"
                    value={novaSolicitacao.paciente}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        paciente: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Situação
                  </label>
                  <textarea
                    value={novaSolicitacao.situacao}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        situacao: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    rows="3"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Recursos Necessários
                  </label>
                  <input
                    type="text"
                    value={novaSolicitacao.recursos}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        recursos: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Urgência
                  </label>
                  <select
                    value={novaSolicitacao.urgencia}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        urgencia: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="normal">Normal</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Local de Origem
                  </label>
                  <input
                    type="text"
                    value={novaSolicitacao.local_origem}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        local_origem: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Local de Destino
                  </label>
                  <input
                    type="text"
                    value={novaSolicitacao.local_destino}
                    onChange={(e) =>
                      setNovaSolicitacao({
                        ...novaSolicitacao,
                        local_destino: e.target.value,
                      })
                    }
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border rounded-md text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600"
                >
                  Criar Solicitação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnfermeiroHome;