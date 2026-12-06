import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo, Icon } from '../components/Icons';
import { useAccount, signIn, signUp, signInWithGoogle } from '../lib/account';
import { isNative } from '../lib/fileio';
import { tap } from '../lib/haptics';
import { toast } from '../lib/toast';

function friendlyAuthError(msg) {
  const s = String(msg || 'Something went wrong.');
  if (/invalid login/i.test(s)) return 'Wrong email or password. Try again.';
  if (/already registered|already exists/i.test(s)) return 'This email already has an account — sign in instead.';
  if (/rate limit|too many/i.test(s)) return 'Too many attempts. Please wait a minute.';
  if (/confirm|not confirmed/i.test(s)) return 'Please confirm your email first, then sign in.';
  if (/fetch|network|Failed to fetch/i.test(s)) return 'No internet connection. Check your network.';
  return s;
}

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/';
  const { session, complete, loading, needsProfile } = useAccount();
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (loading) return;
    if (session && complete) navigate(next, { replace: true });
    else if (session && needsProfile) navigate('/profile', { replace: true });
  }, [session, complete, needsProfile, loading, next, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null); setNotice(null); setBusy(true); tap();
    try {
      if (mode === 'signup') {
        const data = await signUp(email.trim(), password);
        if (data.session) {
          toast('Welcome to PaperKit! 🎉', 'success');
        } else {
          setNotice('Account created! Check your email to confirm, then sign in.');
          setMode('signin');
        }
      } else {
        await signIn(email.trim(), password);
        toast('Signed in ✓', 'success');
      }
    } catch (err) {
      setError(friendlyAuthError(err?.message));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null); setBusy(true); tap();
    try {
      await signInWithGoogle();
      if (isNative()) setBusy(false);
    } catch (err) {
      setError(friendlyAuthError(err?.message));
      setBusy(false);
    }
  };

  return (
    <div className="auth page">
      <div className="auth__card glass">
        <div className="auth__brand">
          <Logo size={56} />
          <h1 className="auth__title">Welcome to PaperKit</h1>
          <p className="auth__sub">Sign in to unlock all 99 tools. Your files still never leave your phone.</p>
        </div>
        <button className="btn btn--google btn--block" onClick={google} disabled={busy}>
          <Icon name="google" size={19} /> Continue with Google
        </button>
        <div className="auth__divider"><span>or with email</span></div>
        <form onSubmit={submit} className="auth__form">
          <label className="auth__field">
            <span>Email</span>
            <input type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="auth__field">
            <span>Password</span>
            <input type="password" required minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          </label>
          {error && <p className="auth__error" role="alert"><Icon name="x" size={15} /> {error}</p>}
          {notice && <p className="auth__notice"><Icon name="check" size={15} /> {notice}</p>}
          <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
            {busy ? <span className="spinner spinner--sm spinner--light" /> : <Icon name={mode === 'signup' ? 'plus' : 'logout'} size={17} />}
            {mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth__switch">
          {mode === 'signup' ? 'Already have an account?' : 'New to PaperKit?'}{' '}
          <button className="linklike" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); setNotice(null); }}>
            {mode === 'signup' ? 'Sign in' : 'Create one'}
          </button>
        </p>
        <p className="auth__privacy">
          <Icon name="shield" size={13} /> We only store your name, profession, email &amp; contact to personalise the app. Files are processed on-device.
        </p>
        <Link className="auth__browse" to="/">Just browse the tools first →</Link>
      </div>
    </div>
  );
}
