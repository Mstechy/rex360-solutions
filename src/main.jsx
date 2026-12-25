import React from 'react'
import ReactDOM from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
import './index.css' // This imports the Green/Blue styling you just created

// Keep production DevTools useful: verbose development traces from payment and
// data-loading flows should never compete with real runtime errors.
if (!import.meta.env.DEV) {
  console.log = () => {};
  console.warn = () => {};
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </React.StrictMode>,
)
