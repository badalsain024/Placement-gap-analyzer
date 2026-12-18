import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import AuthShell from './AuthShell.jsx';

export default function Login() {
  const { data, update, loginWithBackend } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const go = async () => {
    setErr('');
    if (!f.email.trim() || !f.password) { setErr('Email and password are required.'); return; }
    setBusy(true);
    try {
      await loginWithBackend(f.email.trim(), f.password);
      toast('Welcome back!', 'success');
      navigate('/dashboard');
    } catch (e) {
      // Fallback: try localStorage account (demo / offline mode)
      const u = data.user;
      if (u && f.email.trim().toLowerCase() === u.email && f.password === u.password) {
        update((p) => ({ ...p, session: true }));
        toast('Logged in (offline mode).', 'info');
        navigate(data.setupDone ? '/dashboard' : '/setup');
      } else {
        setErr(e.message || 'Login failed. Check your credentials.');
      }
    } finally { setBusy(false); }
  };

  const demo = () => {
    update((p) => ({
      ...p, session: true, setupDone: false, useBackend: false,
      user: { name: 'Demo Student', email: 'demo@college.edu', password: 'demo', college: 'J.C. Bose University', degree: 'B.Tech Computer Science', gradYear: '2026' },
    }));
    navigate('/setup');
  };

  return (
    <AuthShell
      title="Login"
      sub="Continue where you left off."
      footer={<>New here?{' '}<button className="font-semibold text-indigo-300 hover:underline" onClick={() => navigate('/register')}>Create an account</button></>}
    >
      <Field label="Email">
        <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@college.edu" onKeyDown={(e) => e.key === 'Enter' && go()} />
      </Field>
      <Field label="Password">
        <Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Your password" onKeyDown={(e) => e.key === 'Enter' && go()} />
      </Field>
      {err && <p className="flex items-start gap-2 text-[12.5px] text-rose2"><Icon name="alert" size={14} className="mt-0.5" />{err}</p>}
      <Button className="w-full" size="lg" onClick={go} disabled={busy}>
        {busy ? 'Logging in…' : 'Login'}
        {!busy && <Icon name="arrow" size={16} />}
      </Button>
      <div className="flex items-center gap-3 text-[11px] text-muted"><i className="h-px flex-1 bg-line" />or<i className="h-px flex-1 bg-line" /></div>
      <Button className="w-full" variant="ghost" onClick={demo}>Start a fresh demo account</Button>
      <p className="text-[11.5px] leading-relaxed text-muted/70">Demo account works offline — no backend needed.</p>
    </AuthShell>
  );
}
