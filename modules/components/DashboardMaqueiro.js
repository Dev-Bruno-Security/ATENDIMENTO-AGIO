import React from 'react';
import ListaSolicitacoes from './ListaSolicitacoes';

const DashboardMaqueiro = () => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Minhas Atribuições</h2>
      <ListaSolicitacoes />
    </div>
  );
};

export default DashboardMaqueiro;
