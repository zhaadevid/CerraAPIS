import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const clerkPublishableKey =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string'
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
    : '';

if (typeof document !== 'undefined') {
  const existingCanonical = document.querySelector('link[rel="canonical"]');
  if (!existingCanonical) {
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = `https://cerrapi.web.id${window.location.pathname || '/'}`;
    document.head.appendChild(canonical);
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {clerkPublishableKey ? (
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <App />
      </ClerkProvider>
    ) : (
      <App />
    )}
  </ErrorBoundary>
);
