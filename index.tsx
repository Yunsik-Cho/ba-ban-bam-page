import React from 'react';
import ReactDOM from 'react-dom/client';
import Landing from './Landing';
import './styles.css';

const App = React.lazy(() => import('./App.tsx'));

function Root() {
  const [entered, setEntered] = React.useState(false);
  if (!entered) return <Landing onEnter={() => setEntered(true)} />;
  return <React.Suspense fallback={<main className="min-h-screen grid place-items-center text-white">입장 중…</main>}><App /></React.Suspense>;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
