import React, { useState, useEffect } from 'react';
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const Relatorios = () => {
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(true);
  const { apiRequest } = useApp();
  useEffect(() => {
    const carregarResumo = async () => {
      const data = await apiRequest('/relatorios/resumo');
      if (data) {
        setResumo(data);
      }
      setLoading(false);
    };
    carregarResumo();
  }, []);
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Relatórios</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Hoje</p>
              <p className="text-3xl font-bold text-gray-900">{resumo?.total || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pendentes</p>
              <p className="text-3xl font-bold text-yellow-600">{resumo?.pendentes || 0}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <AlertTriangle className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Em Andamento</p>
              <p className="text-3xl font-bold text-orange-600">{resumo?.em_andamento || 0}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Concluídas</p>
              <p className="text-3xl font-bold text-green-600">{resumo?.concluidas || 0}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Status dos Maqueiros</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Disponíveis</span>
              <span className="text-green-600 font-semibold">{resumo?.maqueiros_disponiveis || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Ocupados</span>
              <span className="text-red-600 font-semibold">{resumo?.maqueiros_ocupados || 0}</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Estatísticas</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Taxa de Conclusão</span>
              <span className="text-blue-600 font-semibold">{resumo?.total ? Math.round((resumo.concluidas / resumo.total) * 100) : 0}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Média de Resposta</span>
              <span className="text-green-600 font-semibold">{'< 5 min'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Relatorios;
