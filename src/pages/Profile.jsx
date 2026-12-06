import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo, Icon } from '../components/Icons';
import { useAccount } from '../lib/account';
import { tap, success } from '../lib/haptics';
import { toast } from '../lib/toast';

const PROFESSIONS = ['Student', 'Teacher', 'Engineer', 'Doctor', 'Business', 'Designer', 'Developer', 'Government job', 'Freelancer', 'Other'];

function friendlyProfileError(msg) {
  const s = String(msg || 'Could not save your profile.');
  if (/relation|does not exist|schema cache|PGRST205/i.test(s)) return 'Backend is being set up. Please try again in a moment.';
  if (/fetch|network/i.test(s)) return 'No internet connection. Check your network.';
  if (/row-level security|RLS|permission/i.test(s)) return 'Permission issue — please sign out and sign in again.';
  return s;
}

export default function Profile() {
  const navigate = useNavigate();
  const { session, profile, email, loading, complete, saveProfile, signOut } = useAccount();
  const [fullName, setFullName] = useState('');
  const [profession, setProfession] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (loading) return;
    if (!session) { navigate('/login', { replace: true }); return; }
    if (complete) { navigate('/', { replace: true }); return; }
    if (profile) {
      setFullName(profile.full_name || '');
      setProfession(profile.profession || '');
      setPhone(profile.phone || '');
    } else if (session.user?.user_metadata?.full_name) {
      setFullName(session.user.user_metadata.full_name);
    }
  }, [session, profile, complete, loading, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    if (fullName.trim().length < 2) return setError('Please enter your full name.');
    if (!profession) return setError('Please choose your profession.');
    if (cleanPhone.replace(/\D/g, '').length < 10) return setError('Please enter a valid contact number (at least 10 digits).');
    setBusy(true); tap();
    try {
      await saveProfile({ full_name: fullName.trim(), profession, phone: cleanPhone });
      success();
      toast('Profile complete — all tools unlocked! 🎉', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(friendlyProfileError(err?.message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth page">
      <div className="auth__card glass">
        <div className="auth__brand">
          <Logo size={52} />
          <h1 className="auth__title">Complete your profile</h1>
          <p className="auth__sub">One last step. This helps us personalise PaperKit for you.</p>
        </div>
        <form onSubmit={submit} className="auth__form">
          <label className="auth__field">
            <span><Icon name="user" size={14} /> Full name</span>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" autoComplete="name" />
          </label>
          <label className="auth__field">
            <span><Icon name="briefcase" size={14} /> Profession</span>
            <select value={profession} onChange={(e) => setProfession(e.target.value)} required>
              <option value="" disabled>Choose your profession</option>
              {PROFESSIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label className="auth__field">
            <span><Icon name="mail" size={14} /> Email (auto-synced)</span>
            <input type="email" value={email} readOnly disabled className="auth__readonly" />
          </label>
          <label className="auth__field">
            <span><Icon name="phone" size={14} /> Contact number <em className="auth__req">required</em></span>
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" autoComplete="tel" />
          </label>
          {error && <p className="auth__error" role="alert"><Icon name="x" size={15} /> {error}</p>}
          <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
            {busy ? <span className="spinner spinner--sm spinner--light" /> : <Icon name="check" size={17} />}
            Save &amp; unlock tools
          </button>
        </form>
        <p className="auth__privacy">
          <Icon name="shield" size={13} /> Your contact is only used for account support — never shared or sold.
        </p>
        <button className="auth__browse" onClick={async () => { await signOut(); navigate('/login'); }}>Sign out</button>
      </div>
    </div>
  );
}
