import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/atkinson-hyperlegible-mono';
import App from './App';
import { installToggleSquash } from './motion';
import { installSetup } from './install';
import { updateSetup } from './update';
import { reportSetup } from './report';
import { offlineSetup } from './offline';

installToggleSquash();
installSetup();
updateSetup();
reportSetup();
offlineSetup();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
