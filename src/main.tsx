import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/manrope/index.css';
import './styles/tokens.css';
import './styles/primitives.css';
import './styles/setup-hero.css';
import './styles/setup-panel.css';
import './styles/topbar.css';
import './styles/sidebar.css';
import './styles/board.css';
import './styles/pitch.css';
import './styles/game-responsive.css';
import './styles/modals-shared.css';
import './styles/modals-actions.css';
import './styles/modals-assets.css';
import './styles/modals-market.css';
import './styles/modals-packs.css';
import './styles/modals-trade.css';
import './styles/modals-rules.css';
import './styles/coach-tour.css';
import App from './App';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
