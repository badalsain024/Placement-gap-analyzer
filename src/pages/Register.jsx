import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { DEGREES, GRAD_YEARS } from '../data/roles.js';
import Button from '../components/ui/Button.jsx';
import Icon from '../components/ui/Icon.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';
import AuthShell from './AuthShell.jsx';

export default function Register() {
  const { update, registerWithBackend } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', college: '', degree: DEGREES[0], gradYear: GRAD_YEARS[0] });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    setErr('');
    if (!f.name.trim() || !f.email.trim() || f.password.length < 4 || !f.college.trim()) {
      setErr('Fill in name, email, college and a password of at least 4 characters.');
      return;
    }
    setBusy(true);
    try {
      await registerWithBackend(f);
      toast('Account created! Welcome aboard.', 'success');
      navigate('/setup');
    } catch (e) {
      // Offline fallback — store in localStorage
      if (e.message.includes('fetch') || e.message.includes('Failed to fetch') || e.message.includes('NetworkError')) {
        update((prev) => ({
          ...prev, session: true, setupDone: false, useBackend: false,
          user: { name: f.name.trim(), email: f.email.trim().toLowerCase(), password: f.password, college: f.college.trim(), degree: f.degree, gradYear: f.gradYear },
        }));
        toast('Account created (offline mode).', 'info');
        navigate('/setup');
      } else {
        setErr(e.message || 'Registration failed.');
      }
    } finally { setBusy(false); }
  };

  return (
    <AuthShell
      title="Create your student account"
      sub="Your data is saved to the database and persists across devices."
      footer={<>Already registered?{' '}<button className="font-semibold text-indigo-300 hover:underline" onClick={() => navigate('/login')}>Login</button></>}
    >
      <Field label="Full name"><Input value={f.name} onChange={set('name')} placeholder="Enter your name" /></Field>
      <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} placeholder="you@college.edu" /></Field>
      <Field label="Password"><Input type="password" value={f.password} onChange={set('password')} placeholder="Min 4 characters" /></Field>
      <Field label="College"><Input value={f.college} onChange={set('college')} placeholder="Your college name" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Degree">
          <Select value={f.degree} onChange={set('degree')}>{DEGREES.map((d) => <option key={d}>{d}</option>)}</Select>
        </Field>
        <Field label="Graduation year">
          <Select value={f.gradYear} onChange={set('gradYear')}>{GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
        </Field>
      </div>
      {err && <p className="flex items-start gap-2 text-[12.5px] text-rose2"><Icon name="alert" size={14} className="mt-0.5" />{err}</p>}
      <Button className="w-full" size="lg" onClick={submit} disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'}
        {!busy && <Icon name="arrow" size={16} />}
      </Button>
    </AuthShell>
  );
}
