import React from 'react';
import ReactDOM from 'react-dom/client';
import Landing from './Landing';
import EmailConfirmationNotice from './components/EmailConfirmationNotice';
import './styles.css';

const App = React.lazy(() => import('./App.tsx'));
const isSignupReturn = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'signup';

function Root() {
  const [entered, setEntered] = React.useState(false);
  const [confirmed, setConfirmed] = React.useState(false);
  React.useEffect(() => {
    if (!isSignupReturn) return;
    let active = true;
    void import('./lib/supabase').then(async ({ supabase }) => {
      if (!supabase) return;
      const { data, error } = await supabase.auth.getSession();
      if (active && !error && data.session) setConfirmed(true);
    });
    return () => { active = false; };
  }, []);
  if (confirmed) return <EmailConfirmationNotice onContinue={() => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setConfirmed(false);
    setEntered(true);
  }} />;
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
