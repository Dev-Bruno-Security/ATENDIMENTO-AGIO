import React, { useState } from 'react';
import ListaSolicitacoes from './ListaSolicitacoes';
import CriarSolicitacao from './CriarSolicitacao';

const DashboardEnfermeiro = () => {
  const [showModal, setShowModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const handleSuccess = () => {
    setRefreshKey(prev => prev + 1);
  };
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Minhas Solicitações</h2>
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2">
          <span>Nova Solicitação</span>
        </button>
      </div>
      <div key={refreshKey}>
        <ListaSolicitacoes />
      </div>
      {showModal && (
        <CriarSolicitacao onClose={() => setShowModal(false)} onSuccess={handleSuccess} />
      )}
    </div>
  );
};

export default DashboardEnfermeiro;
