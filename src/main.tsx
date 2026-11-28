import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { GameErrorBoundary } from './components/GameErrorBoundary.tsx';
import { StoryProgressionProvider } from './contexts/StoryProgressionContext.tsx';
import { migrateExistingProtectedSaves } from './utils/secureSaveStorage.ts';
import './index.css';

if (typeof window !== 'undefined') {
  migrateExistingProtectedSaves();

  // Deter asset extraction: disable right-click context menus & dragging on game canvases and images
  const isProtectedMediaTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest('img, canvas'));
  };
  document.addEventListener(
    'contextmenu',
    (e) => {
      if (isProtectedMediaTarget(e.target)) {
        e.preventDefault();
      }
    },
    true
  );
  document.addEventListener(
    'dragstart',
    (e) => {
      if (isProtectedMediaTarget(e.target)) {
        e.preventDefault();
      }
    },
    true
  );

  if ('caches' in window) {
    window.caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k === 'b2b-game-artwork-cache' ||
                (k.startsWith('b2b-game-artwork-cache') && k !== 'b2b-game-artwork-cache-v4')
            )
            .map((k) => window.caches.delete(k))
        )
      )
      .catch(() => undefined);
  }
  if ('serviceWorker' in navigator) {
    registerSW({ immediate: true });
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <GameErrorBoundary>
      <StoryProgressionProvider>
        <App />
      </StoryProgressionProvider>
    </GameErrorBoundary>
  );
}
