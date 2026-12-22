import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>{window.location.pathname === '/admin' ? <AdminDashboard /> : <App />}</React.StrictMode>,
)
