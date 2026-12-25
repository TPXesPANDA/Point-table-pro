import { useState } from 'react';
import { useAuth } from './AuthProvider.jsx';
import ThemeBackdrop from './ThemeBackdrop.jsx';

export default function AuthPage({ onClose }) {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState('signin'); // signin | signup | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const switchTo = (m) => { setMode(m); setError(''); setInfo(''); };

  async function submit(e) {
    e.preventDefault();
    setError(''); setInfo('');
    if (mode !== 'reset' && password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      if (mode === 'signin') await signIn(email.trim(), password);
      else if (mode === 'signup') {
        const r = await signUp(email.trim(), password, name.trim());
        if (r.needsConfirmation) setInfo('Account created. Check your email and click the confirmation link, then sign in.');
      } else {
        await resetPassword(email.trim());
        setInfo('If that email has an account, a reset link is on its way.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally { setBusy(false); }
  }

  const title = mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create your account' : 'Reset password';

  return (
    <div className="pt-screen has-bg">
      <ThemeBackdrop />
      <form className="pt-card" onSubmit={submit}>
        <h1 className="pt-brand">▦ Point Table Pro</h1>
        <h2>{title}</h2>
        <p className="pt-muted">Browsing themes is free. Sign in to use them, build tournaments and export poster-ready tables.</p>

        {mode === 'signup' && (
          <label>Name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} />
          </label>
        )}
        <label>Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        {mode !== 'reset' && (
          <label>Password
            <input type={show ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                   autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
          </label>
        )}

        {mode !== 'reset' && <button type="button" className="pt-btn ghost" onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>}

        {error && <div className="pt-msg err" role="alert">{error}</div>}
        {info && <div className="pt-msg ok" role="status">{info}</div>}

        <button className="pt-btn" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
        </button>

        <div className="pt-links">
          {mode !== 'signin' && <button type="button" onClick={() => switchTo('signin')}>Back to sign in</button>}
          {mode === 'signin' && <button type="button" onClick={() => switchTo('signup')}>Create an account</button>}
          {mode === 'signin' && <button type="button" onClick={() => switchTo('reset')}>Forgot password?</button>}
        </div>
        {onClose && <button type="button" className="pt-btn ghost" onClick={onClose}>Not now</button>}
      </form>
    </div>
  );
}
