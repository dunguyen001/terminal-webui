import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@radix-ui/themes/styles.css'
import ToastProvider from './components/ToastProvider.jsx'
import ThemeProvider from './theme/ThemeProvider.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ThemeProvider>
  </React.StrictMode>
)
