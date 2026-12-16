import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import './styles/global.css';
import App from './App';
import SeoMetadata from './components/SeoMetadata';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
class ErrorBoundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error) {
    console.error('CoreX screen error', error);
  }
  render() {
    return this.state.error ? (
      <div className="boot">
        <div className="card">
          <h1>Something went wrong.</h1>
          <p>Refresh to reload your workspace. Your saved records are safe.</p>
          <button className="button primary" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      </div>
    ) : (
      this.props.children
    );
  }
}
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <SeoMetadata />
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
