import React, { useState, useEffect } from 'react';
import { Clock, MapPin, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const ListaSolicitacoes = () => {
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, apiRequest } = useApp();
  const carregarSolicitacoes = async () => {
    setLoading(true);
    const data = await apiRequest('/solicitacoes');
    if (data) {
      setSolicitacoes(data);
    }
    setLoading(false);
  };
  useEffect(() => {
    carregarSolicitacoes();
  }, []);
  const getStatusColor = (status) => {
    switch (status) {
      case 'pendente': return 'bg-yellow-100 text-yellow-800';
      case 'atribuida': return 'bg-blue-100 text-blue-800';
      case 'em_andamento': return 'bg-orange-100 text-orange-800';
      case 'concluida': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  const getUrgenciaColor = (urgencia) => {
    switch (urgencia) {
      case 'baixa': return 'text-green-600';
      case 'normal': return 'text-blue-600';
      case 'alta': return 'text-orange-600';
      case 'critica': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };
  const aceitarSolicitacao = async (solicitacaoId) => {
    await apiRequest('/maqueiro/aceitar', {
      method: 'POST',
      body: JSON.stringify({ solicitacaoId })
    });
    carregarSolicitacoes();
  };
  const finalizarSolicitacao = async (solicitacaoId) => {
    await apiRequest(`/solicitacao/${solicitacaoId}/finalizar`, {
      method: 'PATCH'
    });
    carregarSolicitacoes();
  };
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {solicitacoes.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Nenhuma solicitação encontrada</p>
        </div>
      ) : (
        solicitacoes.map((solicitacao) => (
          <div key={solicitacao.id} className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center space-x-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(solicitacao.status)}`}>{solicitacao.status.replace('_', ' ').toUpperCase()}</span>
                <span className={`font-medium ${getUrgenciaColor(solicitacao.urgencia)}`}>{solicitacao.urgencia.toUpperCase()}</span>
              </div>
              <span className="text-sm text-gray-500">{new Date(solicitacao.criadaEm).toLocaleString('pt-BR')}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm font-medium text-gray-700">Paciente:</p>
                <p className="text-gray-900">{solicitacao.paciente}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Enfermeiro:</p>
                <p className="text-gray-900">{solicitacao.enfermeiro.nome}</p>
              </div>
            </div>
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700">Situação:</p>
              <p className="text-gray-900">{solicitacao.situacao}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-gray-500" />
                <span className="text-sm"><span className="font-medium">De:</span> {solicitacao.localOrigem}</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-gray-500" />
                <span className="text-sm"><span className="font-medium">Para:</span> {solicitacao.localDestino}</span>
              </div>
            </div>
            {solicitacao.recursos && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700">Recursos:</p>
                <p className="text-gray-900">{solicitacao.recursos}</p>
              </div>
            )}
            {solicitacao.maqueiro && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700">Maqueiro:</p>
                <p className="text-gray-900">{solicitacao.maqueiro.nome} - {solicitacao.maqueiro.matricula}</p>
              </div>
            )}
            {user.tipo === 'maqueiro' && solicitacao.status === 'atribuida' && solicitacao.maqueiro?.id === user.id && (
              <div className="flex gap-2">
                <button onClick={() => aceitarSolicitacao(solicitacao.id)} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Aceitar</span>
                </button>
              </div>
            )}
            {user.tipo === 'maqueiro' && solicitacao.status === 'em_andamento' && solicitacao.maqueiro?.id === user.id && (
              <div className="flex gap-2">
                <button onClick={() => finalizarSolicitacao(solicitacao.id)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4" />
                  <span>Finalizar</span>
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default ListaSolicitacoes;
