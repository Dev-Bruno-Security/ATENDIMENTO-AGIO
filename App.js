import AppProvider from './modules/context/AppProvider';
import AppContent from './modules/components/AppContent';
import React from 'react';

const App = () => (
  <AppProvider>
    <AppContent />
  </AppProvider>
);

export default App;
