import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AuthGate from './components/AuthGate.jsx'
import FirstRunStorageGate from './components/FirstRunStorageGate.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <FirstRunStorageGate>
      <AuthGate>
        <App />
      </AuthGate>
    </FirstRunStorageGate>
  </React.StrictMode>,
)
