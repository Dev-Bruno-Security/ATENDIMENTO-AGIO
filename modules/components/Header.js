import React from 'react';
import { User, Bell, LogOut } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const Header = () => {
  const { user, logout, notifications } = useApp();
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <h1 className="ml-3 text-xl font-bold text-gray-900">Sistema Ágio</h1>
          </div>
          <div className="flex items-center space-x-4">
            {notifications.length > 0 && (
              <div className="relative">
                <Bell className="w-6 h-6 text-gray-600" />
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{notifications.length}</span>
              </div>
            )}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">{user.nome}</span>
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{user.tipo}</span>
            </div>
            <button onClick={logout} className="p-2 text-gray-500 hover:text-gray-700 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
