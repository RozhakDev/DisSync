import { FluentProvider } from '@fluentui/react-components';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { simvizionTheme } from './theme/simvizionTheme.js';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container not found.');
}

createRoot(container).render(
  <StrictMode>
    <FluentProvider theme={simvizionTheme}>
      <App />
    </FluentProvider>
  </StrictMode>,
);
