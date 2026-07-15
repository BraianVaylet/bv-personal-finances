// @bv/web — punto de entrada del frontend.
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@medano-ui/react';
import { App } from './App';
import { createQueryClient } from './lib/queryClient';
import './styles.css';

const queryClient = createQueryClient();
const el = document.getElementById('root');
if (el) {
  createRoot(el).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider storageKeys={{ theme: 'bv-theme', accent: 'bv-accent' }}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
}
