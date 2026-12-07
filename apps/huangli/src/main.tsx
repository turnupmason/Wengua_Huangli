import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { startAccounts } from './services/accounts';
import { App } from './ui/App';
import './almanac.css';
import './app.css';
import './account.css';

startAccounts();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
