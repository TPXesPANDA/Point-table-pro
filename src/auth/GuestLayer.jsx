import { useEffect, useState } from 'react';
import AuthPage from './AuthPage.jsx';
import { installGuard } from './guestGuard.js';

export default function GuestLayer() {
  const [open, setOpen] = useState(false);
  useEffect(() => installGuard(() => setOpen(true)), []);
  return (
    <>
      {!open && <button className="pt-signin" onClick={() => setOpen(true)}>Sign in</button>}
      {open && <AuthPage onClose={() => setOpen(false)} />}
    </>
  );
}
