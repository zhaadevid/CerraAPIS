import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const clerkPublishableKey =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string'
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
    : '';

const clerkProxyEnv =
  typeof import.meta.env.VITE_CLERK_PROXY_URL === 'string'
    ? import.meta.env.VITE_CLERK_PROXY_URL.trim()
    : '';

const clerkProxyUrl = clerkProxyEnv
  ? clerkProxyEnv.startsWith('http')
    ? clerkProxyEnv.replace(/\/+$/, '')
    : typeof window !== 'undefined'
    ? `${window.location.origin}${clerkProxyEnv.startsWith('/') ? '' : '/'}${clerkProxyEnv.replace(/\/+$/, '')}`
    : clerkProxyEnv
  : undefined;

if (typeof document !== 'undefined') {
  const path = (window.location.pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const canonicalPath = path === '/terms' || path === '/privacy' ? path : '/';
  const existingCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (existingCanonical) {
    existingCanonical.href = `https://cerrapi.web.id${canonicalPath}`;
  } else {
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = `https://cerrapi.web.id${canonicalPath}`;
    document.head.appendChild(canonical);
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    {clerkPublishableKey ? (
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        proxyUrl={clerkProxyUrl}
        telemetry={false}
      >
        <App />
      </ClerkProvider>
    ) : (
      <App />
    )}
  </ErrorBoundary>
);
