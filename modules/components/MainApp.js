import React, { useState } from 'react';
import Header from './Header';
import DashboardEnfermeiro from './DashboardEnfermeiro';
import DashboardMaqueiro from './DashboardMaqueiro';
import Relatorios from './Relatorios';
import { User, Clock } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const MainApp = () => {
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState('dashboard');
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: User },
    { id: 'relatorios', label: 'Relatórios', icon: Clock }
  ];
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return user.tipo === 'enfermeiro' ? <DashboardEnfermeiro /> : <DashboardMaqueiro />;
      case 'relatorios':
        return <Relatorios />;
      default:
        return user.tipo === 'enfermeiro' ? <DashboardEnfermeiro /> : <DashboardMaqueiro />;
    }
  };
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <nav className="flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-colors ${activeTab === tab.id ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:text-gray-900'}`}>
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default MainApp;
