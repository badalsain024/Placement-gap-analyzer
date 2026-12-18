import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { SKILL_GROUPS, skillName } from '../data/skills.js';
import { DEGREES, DOMAINS, GRAD_YEARS, ROLES, TIMELINES } from '../data/roles.js';
import { profileApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';
import Meter from '../components/charts/Meter.jsx';

export default function Profile() {
  const { data, update, latest, reset } = useApp();
  const navigate = useNavigate();
  const fileRef = useRef();
  const [p, setP] = useState(data.profile);
  const [u, setU] = useState(data.user || {});
  const [skills, setSkills] = useState(data.skills);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [err, setErr] = useState('');
  const toast = useToast();

  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const toggle = (id) => setSkills((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const save = async () => {
    setErr(''); setBusy(true);
    try {
      const payload = {
        name: u.name, college: u.college, degree: u.degree, gradYear: u.gradYear, phone: u.phone || '',
        cgpa: p.cgpa, tenth: p.tenth, twelfth: p.twelfth, backlogs: p.backlogs,
        role: p.role, domain: p.domain, studyMinutes: p.studyMinutes, timeline: p.timeline,
        projects: (p.projects || []).filter((x) => x.name?.trim()),
        certs: (p.certs || []).filter((x) => x.name?.trim()),
        skills,
      };
      if (data.useBackend) {
        const { profile, user } = await profileApi.update(payload);
        update((prev) => ({ ...prev, profile: { ...prev.profile, ...profile }, skills, user: { ...prev.user, ...user } }));
      } else {
        update((prev) => ({ ...prev, profile: { ...p }, skills, user: { ...prev.user, ...u } }));
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
      toast('Profile saved successfully.', 'success');
    } catch (e) { setErr(e.message || 'Failed to save.'); }
    finally { setBusy(false); }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!data.useBackend) { setErr('Avatar upload requires backend connection.'); return; }
    setAvatarBusy(true); setErr('');
    try {
      const form = new FormData();
      form.append('avatar', file);
      const { avatar } = await profileApi.uploadAvatar(form);
      update((prev) => ({ ...prev, user: { ...prev.user, avatar } }));
      toast('Profile picture updated.', 'success');
    } catch (e) { setErr(e.message || 'Upload failed.'); }
    finally { setAvatarBusy(false); }
  };

  const removeAvatar = async () => {
    if (!data.useBackend) return;
    setAvatarBusy(true);
    try {
      await profileApi.removeAvatar();
      update((prev) => ({ ...prev, user: { ...prev.user, avatar: '' } }));
      toast('Profile picture removed.', 'info');
    } catch (e) { setErr(e.message); }
    finally { setAvatarBusy(false); }
  };

  const notAssessed = latest ? data.skills.filter((s) => latest.skills?.[s] === undefined) : [];
  const latestSkills = latest ? (latest.skills instanceof Map ? Object.fromEntries(latest.skills) : latest.skills) : {};

  return (
    <div>
      <SectionTitle
        title="My profile"
        sub="Edit anything here and the analysis, matching and roadmap recalculate from it."
        right={
          <div className="flex items-center gap-3">
            {saved && <Badge tone="teal"><Icon name="check" size={12} />Saved</Badge>}
            {err && <span className="text-[12px] text-rose2">{err}</span>}
            <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
          </div>
        }
      />

      {/* Avatar */}
      <Card className="mb-5 flex flex-wrap items-center gap-5 p-5">
        <div className="relative">
          {data.user?.avatar ? (
            <img src={data.user.avatar} alt="avatar" className="h-20 w-20 rounded-2xl object-cover ring-2 ring-brand/30" />
          ) : (
            <div className="grid h-20 w-20 place-items-center rounded-2xl bg-brand/15 text-[28px] font-bold text-indigo-300">
              {(data.user?.name || 'S').slice(0, 1).toUpperCase()}
            </div>
          )}
          {avatarBusy && <div className="absolute inset-0 grid place-items-center rounded-2xl bg-black/50"><Icon name="refresh" size={20} className="spin text-white" /></div>}
        </div>
        <div>
          <div className="text-[15px] font-bold">{data.user?.name}</div>
          <div className="text-[13px] text-muted">{data.user?.email}</div>
          <div className="mt-3 flex gap-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()} disabled={avatarBusy}>
              <Icon name="user" size={14} />{data.user?.avatar ? 'Change photo' : 'Upload photo'}
            </Button>
            {data.user?.avatar && (
              <Button size="sm" variant="quiet" onClick={removeAvatar} disabled={avatarBusy}>Remove</Button>
            )}
          </div>
          {!data.useBackend && <p className="mt-2 text-[11px] text-amber2">Connect backend to enable avatar upload.</p>}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-4 text-[15px] font-bold">Personal and education</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><Input value={u.name || ''} onChange={(e) => setU({ ...u, name: e.target.value })} /></Field>
            <Field label="Email"><Input value={u.email || ''} onChange={(e) => setU({ ...u, email: e.target.value })} /></Field>
            <Field label="Phone"><Input value={u.phone || ''} onChange={(e) => setU({ ...u, phone: e.target.value })} placeholder="+91 XXXXX XXXXX" /></Field>
            <Field label="College"><Input value={u.college || ''} onChange={(e) => setU({ ...u, college: e.target.value })} /></Field>
            <Field label="Degree">
              <Select value={u.degree || DEGREES[0]} onChange={(e) => setU({ ...u, degree: e.target.value })}>
                {DEGREES.map((d) => <option key={d}>{d}</option>)}
              </Select>
            </Field>
            <Field label="Graduation year">
              <Select value={u.gradYear || GRAD_YEARS[0]} onChange={(e) => setU({ ...u, gradYear: e.target.value })}>
                {GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}
              </Select>
            </Field>
            <Field label="Current CGPA"><Input value={p.cgpa} onChange={set('cgpa')} /></Field>
            <Field label="10th percentage"><Input value={p.tenth} onChange={set('tenth')} /></Field>
            <Field label="12th percentage"><Input value={p.twelfth} onChange={set('twelfth')} /></Field>
            <Field label="Active backlogs">
              <Select value={p.backlogs} onChange={set('backlogs')}>{['0','1','2','3+'].map((b) => <option key={b}>{b}</option>)}</Select>
            </Field>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 text-[15px] font-bold">Career preferences</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Preferred job role">
              <Select value={p.role} onChange={set('role')}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            </Field>
            <Field label="Preferred domain">
              <Select value={p.domain} onChange={set('domain')}>{DOMAINS.map((d) => <option key={d}>{d}</option>)}</Select>
            </Field>
            <Field label="Daily study time">
              <Select value={p.studyMinutes} onChange={(e) => setP({ ...p, studyMinutes: parseInt(e.target.value, 10) })}>
                {[60,90,120,180,240].map((m) => <option key={m} value={m}>{m / 60} hour{m > 60 ? 's' : ''} / day</option>)}
              </Select>
            </Field>
            <Field label="Target timeline">
              <Select value={p.timeline} onChange={set('timeline')}>{TIMELINES.map((t) => <option key={t}>{t}</option>)}</Select>
            </Field>
          </div>

          <div className="mt-5">
            <div className="mb-2 text-[13px] font-semibold text-muted">Projects</div>
            {(p.projects || []).length === 0 && <p className="text-[13px] text-muted/70">None added.</p>}
            <div className="space-y-2">
              {(p.projects || []).map((x, i) => (
                <div key={i} className="rounded-xl border border-line bg-panel2 px-3.5 py-2.5">
                  <div className="text-[13.5px] font-semibold">{x.name}</div>
                  <div className="text-[12px] text-muted">{x.tech}</div>
                </div>
              ))}
            </div>
            <div className="mb-2 mt-4 text-[13px] font-semibold text-muted">Certifications</div>
            <div className="flex flex-wrap gap-1.5">
              {(p.certs || []).length ? p.certs.map((c, i) => <Badge key={i}>{c.name}</Badge>) : <span className="text-[13px] text-muted/70">None added.</span>}
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <div className="text-[15px] font-bold">Self-declared skills</div>
          <p className="mb-4 mt-1 text-[12.5px] text-muted">Editing this changes which questions the next assessment serves.</p>
          <div className="space-y-4">
            {SKILL_GROUPS.map((g) => (
              <div key={g.id}>
                <div className="mb-2 text-[12px] font-semibold text-muted">{g.label}</div>
                <div className="flex flex-wrap gap-2">
                  {g.skills.map((s) => {
                    const on = skills.includes(s.id);
                    return (
                      <button key={s.id} onClick={() => toggle(s.id)}
                        className={`rounded-xl border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${on ? 'border-brand bg-brand/15 text-indigo-200' : 'border-line bg-panel2 text-muted hover:border-brand/40'}`}>
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-[15px] font-bold">Assessed skills</div>
          <p className="mb-4 mt-1 text-[12.5px] text-muted">Read-only — changes only by taking the assessment.</p>
          {latest ? (
            <div className="space-y-4">
              {Object.entries(latestSkills).map(([id, v]) => (
                <Meter key={id} name={skillName(id)} value={v} note={data.skills.includes(id) ? 'declared and assessed' : 'assessed'} />
              ))}
              {notAssessed.length > 0 && (
                <div className="border-t border-line pt-4">
                  <p className="text-[12.5px] leading-relaxed text-muted">Declared but not yet assessed: {notAssessed.map(skillName).join(', ')}.</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[13px] text-muted">No assessment data yet.</p>
          )}
        </Card>
      </div>

      <Card className="mt-5 flex flex-wrap items-center justify-between gap-4 border-rose2/25 p-5">
        <div>
          <div className="text-[14px] font-bold">Reset all data</div>
          <p className="mt-1 text-[12.5px] text-muted">Clears the account, assessment history and roadmap from this browser.</p>
        </div>
        <Button variant="danger" onClick={() => { if (window.confirm('Clear all stored data and return to the landing page?')) { reset(); navigate('/'); } }}>
          Reset everything
        </Button>
      </Card>
    </div>
  );
}
