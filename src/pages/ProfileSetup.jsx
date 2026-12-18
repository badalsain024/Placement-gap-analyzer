import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { SKILL_GROUPS, skillName } from '../data/skills.js';
import { DEGREES, DOMAINS, GRAD_YEARS, ROLES, TIMELINES, roleById } from '../data/roles.js';
import { assessableSkills } from '../lib/engine.js';
import { profileApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';

const STEPS = ['Personal', 'Academic', 'Career goal', 'Your skills'];

export default function ProfileSetup() {
  const { data, update } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const [p, setP] = useState(() => ({
    ...data.profile,
    name: data.user?.name || '',
    college: data.user?.college || '',
    degree: data.user?.degree || DEGREES[0],
    gradYear: data.user?.gradYear || GRAD_YEARS[0],
  }));
  const [skills, setSkills] = useState(data.skills || []);
  const [proj, setProj] = useState(data.profile.projects?.length ? data.profile.projects : [{ name: '', tech: '' }]);
  const [certs, setCerts] = useState(data.profile.certs?.length ? data.profile.certs : [{ name: '' }]);
  const [err, setErr] = useState('');

  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const toggle = (id) => setSkills((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const next = async () => {
    setErr('');
    if (step === 0 && (!p.name.trim() || !p.college.trim())) { setErr('Name and college are required.'); return; }
    if (step === 1 && (!p.cgpa || isNaN(parseFloat(p.cgpa)))) { setErr('Enter your current CGPA.'); return; }
    if (step === 3) {
      if (assessableSkills(skills).length < 3) { setErr('Select at least 3 skills.'); return; }
      setBusy(true);
      const payload = {
        name: p.name, college: p.college, degree: p.degree, gradYear: p.gradYear,
        cgpa: p.cgpa, tenth: p.tenth, twelfth: p.twelfth, backlogs: p.backlogs,
        role: p.role, domain: p.domain, studyMinutes: p.studyMinutes, timeline: p.timeline,
        projects: proj.filter((x) => x.name.trim()),
        certs: certs.filter((x) => x.name.trim()),
        skills,
        setupDone: true,
      };
      try {
        if (data.useBackend) {
          const { profile, user } = await profileApi.update(payload);
          update((prev) => ({
            ...prev, setupDone: true, skills,
            user: { ...prev.user, ...user },
            profile: { ...prev.profile, ...profile },
          }));
        } else {
          update((prev) => ({
            ...prev, setupDone: true, skills,
            user: { ...prev.user, name: p.name, college: p.college, degree: p.degree, gradYear: p.gradYear },
            profile: { ...prev.profile, ...p, projects: proj.filter((x) => x.name.trim()), certs: certs.filter((x) => x.name.trim()) },
          }));
        }
        toast('Profile saved! Welcome to your dashboard.', 'success');
        navigate('/dashboard');
      } catch (e) { setErr(e.message || 'Failed to save profile.'); }
      finally { setBusy(false); }
      return;
    }
    setStep((s) => s + 1);
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-[26px] font-bold tracking-tight">Let's understand your current profile</h1>
        <p className="mt-2 text-[14px] text-muted">Four short steps. Everything here feeds the assessment, gap analysis and your roadmap.</p>

        <div className="mt-8 flex gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-brand' : 'bg-line'}`} />
              <div className={`mt-2 text-[11.5px] font-semibold ${i <= step ? 'text-ink' : 'text-muted'}`}>{s}</div>
            </div>
          ))}
        </div>

        <Card className="mt-6 p-6 sm:p-7">
          {step === 0 && (
            <div className="space-y-4">
              <Field label="Full name"><Input value={p.name} onChange={set('name')} /></Field>
              <Field label="College"><Input value={p.college} onChange={set('college')} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Degree">
                  <Select value={p.degree} onChange={set('degree')}>{DEGREES.map((d) => <option key={d}>{d}</option>)}</Select>
                </Field>
                <Field label="Graduation year">
                  <Select value={p.gradYear} onChange={set('gradYear')}>{GRAD_YEARS.map((y) => <option key={y}>{y}</option>)}</Select>
                </Field>
              </div>
              <div>
                <div className="mb-2 text-[13px] font-semibold text-muted">Projects</div>
                <div className="space-y-2">
                  {proj.map((x, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <Input placeholder="Project name" value={x.name} onChange={(e) => setProj((v) => v.map((y, j) => j === i ? { ...y, name: e.target.value } : y))} />
                      <Input placeholder="Technologies used" value={x.tech} onChange={(e) => setProj((v) => v.map((y, j) => j === i ? { ...y, tech: e.target.value } : y))} />
                      <Button variant="quiet" size="sm" onClick={() => setProj((v) => v.length > 1 ? v.filter((_, j) => j !== i) : v)}><Icon name="x" size={15} /></Button>
                    </div>
                  ))}
                </div>
                <Button variant="quiet" size="sm" className="mt-2" onClick={() => setProj((v) => [...v, { name: '', tech: '' }])}><Icon name="plus" size={14} />Add project</Button>
              </div>
              <div>
                <div className="mb-2 text-[13px] font-semibold text-muted">Certifications</div>
                <div className="space-y-2">
                  {certs.map((x, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_auto]">
                      <Input placeholder="Certification name" value={x.name} onChange={(e) => setCerts((v) => v.map((y, j) => j === i ? { name: e.target.value } : y))} />
                      <Button variant="quiet" size="sm" onClick={() => setCerts((v) => v.length > 1 ? v.filter((_, j) => j !== i) : v)}><Icon name="x" size={15} /></Button>
                    </div>
                  ))}
                </div>
                <Button variant="quiet" size="sm" className="mt-2" onClick={() => setCerts((v) => [...v, { name: '' }])}><Icon name="plus" size={14} />Add certification</Button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="10th percentage"><Input inputMode="decimal" value={p.tenth} onChange={set('tenth')} placeholder="88.4" /></Field>
              <Field label="12th percentage"><Input inputMode="decimal" value={p.twelfth} onChange={set('twelfth')} placeholder="82.0" /></Field>
              <Field label="Current CGPA" hint="Used for eligibility checks."><Input inputMode="decimal" value={p.cgpa} onChange={set('cgpa')} placeholder="7.8" /></Field>
              <Field label="Active backlogs">
                <Select value={p.backlogs} onChange={set('backlogs')}>{['0','1','2','3+'].map((b) => <option key={b}>{b}</option>)}</Select>
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Preferred job role" hint="All gap analysis is measured against this role.">
                <Select value={p.role} onChange={set('role')}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
              </Field>
              <Field label="Preferred domain">
                <Select value={p.domain} onChange={set('domain')}>{DOMAINS.map((d) => <option key={d}>{d}</option>)}</Select>
              </Field>
              <Field label="Daily study time" hint="Your roadmap blocks are sized to fit this.">
                <Select value={p.studyMinutes} onChange={(e) => setP({ ...p, studyMinutes: parseInt(e.target.value, 10) })}>
                  {[60,90,120,180,240].map((m) => <option key={m} value={m}>{m / 60} hour{m > 60 ? 's' : ''} / day</option>)}
                </Select>
              </Field>
              <Field label="Target placement timeline">
                <Select value={p.timeline} onChange={set('timeline')}>{TIMELINES.map((t) => <option key={t}>{t}</option>)}</Select>
              </Field>
              <div className="rounded-xl border border-brand/25 bg-brand/[0.07] p-4 sm:col-span-2">
                <div className="text-[13.5px] font-semibold">{roleById(p.role).name}</div>
                <p className="mt-1 text-[13px] text-muted">{roleById(p.role).blurb}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Object.entries(roleById(p.role).req).map(([id, v]) => (
                    <Badge key={id}>{skillName(id)} <span className="font-mono text-muted/70">{v}%</span></Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 className="text-[16px] font-bold">Which skills do you currently know?</h3>
              <p className="mt-1.5 text-[13.5px] text-muted">Select everything you have worked with. The assessment is built only from these.</p>
              <div className="mt-5 space-y-5">
                {SKILL_GROUPS.map((g) => (
                  <div key={g.id}>
                    <div className="mb-2.5 text-[12.5px] font-semibold text-muted">{g.label}</div>
                    <div className="flex flex-wrap gap-2">
                      {g.skills.map((s) => {
                        const on = skills.includes(s.id);
                        return (
                          <button key={s.id} onClick={() => toggle(s.id)}
                            className={`rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors ${on ? 'border-brand bg-brand/15 text-indigo-200' : 'border-line bg-panel2 text-muted hover:border-brand/40 hover:text-ink'}`}>
                            {on && <Icon name="check" size={13} className="mr-1.5 inline" />}{s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex gap-3 rounded-xl border border-amber2/25 bg-amber2/[0.07] p-4">
                <Icon name="alert" size={17} className="mt-0.5 shrink-0 text-amber2" />
                <p className="text-[13px] leading-relaxed text-amber2/90">These are self-declared skills. Your actual proficiency will be evaluated through the assessment.</p>
              </div>
              <p className="mt-3 text-[12.5px] text-muted">{skills.length} selected · {assessableSkills(skills).length} covered by the question bank</p>
            </div>
          )}

          {err && <p className="mt-5 flex items-start gap-2 text-[12.5px] text-rose2"><Icon name="alert" size={14} className="mt-0.5" />{err}</p>}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
            <Button variant="quiet" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><Icon name="back" size={15} />Back</Button>
            <Button onClick={next} disabled={busy}>
              {busy ? 'Saving…' : step === 3 ? 'Save profile and continue' : 'Continue'}
              {!busy && <Icon name="arrow" size={15} />}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
