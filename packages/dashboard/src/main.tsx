import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Hello } from './Hello';

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');
createRoot(root).render(
  <StrictMode>
    <Hello />
  </StrictMode>,
);
