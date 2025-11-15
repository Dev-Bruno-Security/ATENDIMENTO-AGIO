import React from 'react';
import { useApp } from '../context/AppProvider';
import LoginScreen from './LoginScreen';
import MainApp from './MainApp';

const AppContent = () => {
  const { user, token } = useApp();
  if (!user || !token) {
    return <LoginScreen />;
  }
  return <MainApp />;
};

export default AppContent;
