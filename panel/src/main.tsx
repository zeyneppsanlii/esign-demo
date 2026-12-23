import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { MISSING_ROOT_MESSAGE, ROOT_ELEMENT_ID } from './app.constants.ts';
import './styles.css';

const container = document.getElementById(ROOT_ELEMENT_ID);
if (!container) {
  throw new Error(MISSING_ROOT_MESSAGE);
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
