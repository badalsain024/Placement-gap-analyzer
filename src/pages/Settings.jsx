import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import Badge from '../components/ui/Badge.jsx';

export default function Settings() {
  const { data, reset, update } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErr, setPwErr] = useState('');

  const changePassword = async () => {
    setPwErr('');
    if (!pw.current || !pw.next) { setPwErr('Fill in all password fields.'); return; }
    if (pw.next.length < 4) { setPwErr('New password must be at least 4 characters.'); return; }
    if (pw.next !== pw.confirm) { setPwErr('New passwords do not match.'); return; }
    if (!data.useBackend) { setPwErr('Password change requires backend connection.'); return; }
    setPwBusy(true);
    try {
      await api.put('/auth/password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      toast('Password changed successfully.', 'success');
    } catch (e) {
      setPwErr(e.message || 'Failed to change password.');
    } finally { setPwBusy(false); }
  };

  return (
    <div>
      <SectionTitle title="Settings" sub="Manage your account, security and data." />

      {/* Account info */}
      <Card className="mb-5 p-6">
        <div className="mb-4 text-[15px] font-bold">Account</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="text-[12px] font-semibold text-muted">Name</div>
            <div className="mt-1 text-[14px]">{data.user?.name || '—'}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-muted">Email</div>
            <div className="mt-1 text-[14px]">{data.user?.email || '—'}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-muted">College</div>
            <div className="mt-1 text-[14px]">{data.user?.college || '—'}</div>
          </div>
          <div>
            <div className="text-[12px] font-semibold text-muted">Mode</div>
            <div className="mt-1">
              <Badge tone={data.useBackend ? 'teal' : 'amber'}>
                {data.useBackend ? 'Connected to backend' : 'Offline / demo mode'}
              </Badge>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="mt-4" onClick={() => navigate('/profile')}>
          <Icon name="user" size={14} />Edit full profile
        </Button>
      </Card>

      {/* Change password */}
      <Card className="mb-5 p-6">
        <div className="mb-4 text-[15px] font-bold">Change password</div>
        {!data.useBackend && (
          <p className="mb-4 rounded-xl border border-amber2/25 bg-amber2/[0.07] p-3 text-[12.5px] text-amber2/90">
            Password change requires a backend connection. Connect MongoDB to enable this.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password">
            <Input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} placeholder="Current password" disabled={!data.useBackend} />
          </Field>
          <Field label="New password">
            <Input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="Min 4 characters" disabled={!data.useBackend} />
          </Field>
          <Field label="Confirm new password">
            <Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} placeholder="Repeat new password" disabled={!data.useBackend} />
          </Field>
        </div>
        {pwErr && <p className="mt-3 flex items-center gap-2 text-[12.5px] text-rose2"><Icon name="alert" size={13} />{pwErr}</p>}
        <Button className="mt-4" onClick={changePassword} disabled={pwBusy || !data.useBackend}>
          {pwBusy ? 'Changing…' : 'Change password'}
        </Button>
      </Card>

      {/* Data & privacy */}
      <Card className="mb-5 p-6">
        <div className="mb-4 text-[15px] font-bold">Data & privacy</div>
        <div className="space-y-3 text-[13.5px] text-muted">
          <p>· Your assessment data, profile and roadmap are stored in MongoDB (when backend is connected).</p>
          <p>· A local copy is also kept in your browser's localStorage for offline access.</p>
          <p>· Passwords are hashed with bcrypt and never stored in plain text.</p>
          <p>· Correct answers are never sent to the browser — scoring is always server-side.</p>
        </div>
      </Card>

      {/* Danger zone */}
      <Card className="border-rose2/25 p-6">
        <div className="mb-2 text-[15px] font-bold text-rose2">Danger zone</div>
        <p className="mb-4 text-[13px] text-muted">
          Clears all local data including your session, assessment history and roadmap. Useful before a fresh demo run.
          Your MongoDB data is not deleted.
        </p>
        <Button variant="danger" onClick={() => {
          if (window.confirm('Clear all local data and return to the landing page?')) {
            reset();
            navigate('/');
          }
        }}>
          <Icon name="x" size={15} />Clear local data & logout
        </Button>
      </Card>
    </div>
  );
}
