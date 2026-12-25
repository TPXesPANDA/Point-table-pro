import { useEffect, useState } from 'react';
import { hydrate } from '../lib/sync.js';
import Notice from './Notice.jsx';
import { useAuth } from './AuthProvider.jsx';

// Loads the user's saved data into the editor's storage before the editor starts.
export default function SyncGate({ userId, children }) {
  const { signOut } = useAuth();
  const [state, setState] = useState('loading'); // loading | ready | error
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState('loading');
    hydrate(userId).then(() => alive && setState('ready'), (e) => { console.error(e); alive && setState('error'); });
    return () => { alive = false; };
  }, [userId, attempt]);

  if (state === 'loading') return <Notice title="Loading your workspace…" />;
  if (state === 'error') return (
    <Notice title="Couldn't load your data"
      actions={<><button className="pt-btn" onClick={() => setAttempt((a) => a + 1)}>Try again</button>
                 <button className="pt-btn ghost" onClick={signOut}>Sign out</button></>}>
      Your saved work was not touched. Check your connection and try again.
    </Notice>
  );
  return children;
}
