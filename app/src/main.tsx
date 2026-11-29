// Register default Trusted Types policy to prevent TrustedScript / TrustedHTML blocks in modern browsers
if (typeof window !== 'undefined' && (window as any).trustedTypes && (window as any).trustedTypes.createPolicy) {
  try {
    (window as any).trustedTypes.createPolicy('default', {
      createHTML: (string: string) => string,
      createScript: (string: string) => string,
      createScriptURL: (string: string) => string,
    });
  } catch (_e) {
    // Policy already declared
  }
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { SafeSection, AppCrashFallback } from './components/SafeSection';
import './index.css';

// Auto-refresh if a newer production bundle was deployed while the tab was backgrounded
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  let lastHiddenAt = 0;
  let isCheckingUpdate = false;

  const getCurrentBundleSrc = (): string | null => {
    const scripts = Array.from(document.querySelectorAll('script[type="module"]'));
    for (const s of scripts) {
      const src = s.getAttribute('src') || '';
      if (src.includes('/assets/index-')) return src;
    }
    return null;
  };

  const checkForNewDeployment = async () => {
    if (isCheckingUpdate) return;
    const currentSrc = getCurrentBundleSrc();
    if (!currentSrc) return;
    isCheckingUpdate = true;
    try {
      const res = await fetch(`/index.html?v=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const html = await res.text();
      const match = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/);
      if (match && match[1] && match[1] !== currentSrc) {
        window.location.reload();
      }
    } catch {
      // Ignore transient offline errors
    } finally {
      isCheckingUpdate = false;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      lastHiddenAt = Date.now();
    } else if (document.visibilityState === 'visible') {
      if (lastHiddenAt === 0 || Date.now() - lastHiddenAt > 30000) {
        checkForNewDeployment();
      }
    }
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      checkForNewDeployment();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SafeSection name="App" fallback={<AppCrashFallback />}>
      <App />
    </SafeSection>
  </StrictMode>,
);
