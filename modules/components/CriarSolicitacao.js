import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const CriarSolicitacao = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    paciente: '',
    situacao: '',
    recursos: '',
    urgencia: 'normal',
    localOrigem: '',
    localDestino: ''
  });
  const [loading, setLoading] = useState(false);
  const { apiRequest } = useApp();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiRequest('/solicitacao', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      onSuccess();
      onClose();
    } catch (error) {
      alert('Erro ao criar solicitação');
    }
    setLoading(false);
  };
  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-lg">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Nova Solicitação</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Paciente</label>
            <input type="text" value={formData.paciente} onChange={(e) => handleChange('paciente', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Situação</label>
            <textarea value={formData.situacao} onChange={(e) => handleChange('situacao', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" rows="3" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Recursos Necessários</label>
            <input type="text" value={formData.recursos} onChange={(e) => handleChange('recursos', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Ex: Cadeira de rodas, Maca, etc." />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Urgência</label>
            <select value={formData.urgencia} onChange={(e) => handleChange('urgencia', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500">
              <option value="baixa">Baixa</option>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
              <option value="critica">Crítica</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Local Origem</label>
              <input type="text" value={formData.localOrigem} onChange={(e) => handleChange('localOrigem', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Local Destino</label>
              <input type="text" value={formData.localDestino} onChange={(e) => handleChange('localDestino', e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500" required />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancelar</button>
            <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">{loading ? 'Criando...' : 'Criar Solicitação'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CriarSolicitacao;
