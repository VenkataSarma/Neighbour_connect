import React from 'react';
import ReactDOM from 'react-dom/client';
import { AdminApp } from './App';
import { AuthProvider } from './store/authStore';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <AdminApp />
    </AuthProvider>
  </React.StrictMode>
);
