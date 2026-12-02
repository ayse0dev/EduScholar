import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { IS_HUB } from './config/site'
import { initSecurityProtection } from './utils/securityProtection'
import { initMobileBridge } from './utils/mobileBridge'

initSecurityProtection();
if (!IS_HUB) initMobileBridge();

const load: Promise<{ default: ComponentType }> = IS_HUB ? import('./HubApp') : import('./App.tsx');

load.then(({ default: Root }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  );
});
