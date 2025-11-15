import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Building2 } from 'lucide-react';

const CadastroUsuario = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nome: '',
    matricula: '',
    senha: '',
    confirmarSenha: '',
    tipo: 'enfermeiro',
    setor: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.senha !== formData.confirmarSenha) {
      setError('As senhas não coincidem');
      return;
    }

    try {
      const response = await fetch('http://localhost:3001/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome: formData.nome,
          matricula: formData.matricula,
          senha: formData.senha,
          tipo: formData.tipo,
          setor: formData.setor,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        navigate('/');
      } else {
        setError(data.message || 'Erro ao cadastrar usuário');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-md w-96">
        <h1 className="text-2xl font-bold text-center mb-6">Cadastro de Usuário</h1>
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Nome Completo
            </label>
            <div className="flex items-center border rounded">
              <span className="p-2 bg-gray-50">
                <User size={20} className="text-gray-500" />
              </span>
              <input
                type="text"
                name="nome"
                value={formData.nome}
                onChange={handleChange}
                className="w-full p-2 outline-none"
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Matrícula
            </label>
            <div className="flex items-center border rounded">
              <span className="p-2 bg-gray-50">
                <Mail size={20} className="text-gray-500" />
              </span>
              <input
                type="text"
                name="matricula"
                value={formData.matricula}
                onChange={handleChange}
                className="w-full p-2 outline-none"
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Tipo de Usuário
            </label>
            <select
              name="tipo"
              value={formData.tipo}
              onChange={handleChange}
              className="w-full p-2 border rounded"
              required
            >
              <option value="enfermeiro">Enfermeiro</option>
              <option value="maqueiro">Maqueiro</option>
            </select>
          </div>

          {formData.tipo === 'enfermeiro' && (
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2">
                Setor
              </label>
              <div className="flex items-center border rounded">
                <span className="p-2 bg-gray-50">
                  <Building2 size={20} className="text-gray-500" />
                </span>
                <input
                  type="text"
                  name="setor"
                  value={formData.setor}
                  onChange={handleChange}
                  className="w-full p-2 outline-none"
                  required={formData.tipo === 'enfermeiro'}
                />
              </div>
            </div>
          )}

          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Senha
            </label>
            <div className="flex items-center border rounded">
              <span className="p-2 bg-gray-50">
                <Lock size={20} className="text-gray-500" />
              </span>
              <input
                type="password"
                name="senha"
                value={formData.senha}
                onChange={handleChange}
                className="w-full p-2 outline-none"
                required
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Confirmar Senha
            </label>
            <div className="flex items-center border rounded">
              <span className="p-2 bg-gray-50">
                <Lock size={20} className="text-gray-500" />
              </span>
              <input
                type="password"
                name="confirmarSenha"
                value={formData.confirmarSenha}
                onChange={handleChange}
                className="w-full p-2 outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
          >
            Cadastrar
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full mt-4 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded"
          >
            Voltar para Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default CadastroUsuario;