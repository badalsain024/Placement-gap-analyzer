import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { COMPANIES } from '../data/companies.js';
import { ROLES } from '../data/roles.js';
import { skillName } from '../data/skills.js';
import { companyMatch } from '../lib/engine.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { Field, Select } from '../components/ui/Field.jsx';
import { HEX } from '../components/ui/tokens.js';
import LockedNotice from '../components/layout/LockedNotice.jsx';

export default function Companies() {
  const { data, latest } = useApp();
  const navigate = useNavigate();
  const [roleF, setRoleF] = useState('all');
  const [skillF, setSkillF] = useState('all');
  const [minMatch, setMinMatch] = useState(0);
  const [eligOnly, setEligOnly] = useState(false);
  const [open, setOpen] = useState(null);

  if (!latest) return <LockedNotice title="Company recommendations" />;

  // Normalise Map fields from backend
  const latestSkills = latest.skills instanceof Map ? Object.fromEntries(latest.skills) : (latest.skills || {});
  const latestAttempt = { ...latest, skills: latestSkills };

  const all = COMPANIES.map((c) => companyMatch(latestAttempt, data.profile, c)).sort((a, b) => b.match - a.match);
  const skillOpts = Array.from(new Set(COMPANIES.flatMap((c) => Object.keys(c.skills))));

  const list = all.filter(
    (c) =>
      (roleF === 'all' || c.roleId === roleF) &&
      (skillF === 'all' || Object.keys(c.skills).includes(skillF)) &&
      c.match >= minMatch &&
      (!eligOnly || c.eligible)
  );

  return (
    <div>
      <SectionTitle
        title="Company recommendations"
        sub="Openings ranked by how well your assessed skills cover their requirements, with eligibility checked against your academic record."
        right={<Badge tone="amber"><Icon name="alert" size={12} />Demo job data</Badge>}
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Job role">
            <Select value={roleF} onChange={(e) => setRoleF(e.target.value)}>
              <option value="all">All roles</option>
              {ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="Required skill">
            <Select value={skillF} onChange={(e) => setSkillF(e.target.value)}>
              <option value="all">Any skill</option>
              {skillOpts.map((s) => <option key={s} value={s}>{skillName(s)}</option>)}
            </Select>
          </Field>
          <Field label={`Minimum match: ${minMatch}%`}>
            <input type="range" min="0" max="100" step="5" value={minMatch}
              onChange={(e) => setMinMatch(parseInt(e.target.value, 10))}
              className="mt-3 w-full accent-indigo-500" />
          </Field>
          <Field label="Eligibility">
            <button onClick={() => setEligOnly((v) => !v)}
              className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] font-semibold transition-colors ${eligOnly ? 'border-teal bg-teal/12 text-teal' : 'border-line bg-panel2 text-muted'}`}>
              {eligOnly ? 'Showing eligible only' : 'Showing all openings'}
            </button>
          </Field>
        </div>
      </Card>

      <p className="mb-4 rounded-xl border border-amber2/25 bg-amber2/[0.06] p-3.5 text-[12.5px] leading-relaxed text-amber2/90">
        These are demo listings created for this prototype. They are not live vacancies and no application is submitted anywhere.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((c) => (
          <Card key={c.id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15.5px] font-bold">{c.company}</h3>
                  <Badge>Demo</Badge>
                </div>
                <div className="mt-0.5 text-[13.5px] font-semibold text-indigo-300">{c.role}</div>
                <div className="mt-1 text-[12.5px] text-muted">{c.location} · {c.ctc}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-[22px] font-semibold" style={{ color: HEX[c.match >= 70 ? 'teal' : c.match >= 50 ? 'amber' : 'rose'] }}>
                  {c.match}%
                </div>
                <div className="text-[11px] text-muted">profile match</div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {c.parts.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-[12.5px]">
                  <span className="flex items-center gap-1.5">
                    <span className={p.met ? 'text-teal' : p.score === null ? 'text-muted' : 'text-amber2'}>
                      <Icon name={p.met ? 'check' : p.score === null ? 'x' : 'alert'} size={12} />
                    </span>
                    {p.name}
                  </span>
                  <span className="font-mono text-muted">{p.score === null ? '—' : p.score + '/' + p.req}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <Badge tone={c.cgpaOk ? 'teal' : 'rose'}><Icon name={c.cgpaOk ? 'check' : 'x'} size={11} />CGPA ≥ {c.minCGPA.toFixed(1)}</Badge>
              <Badge tone={c.backlogOk ? 'teal' : 'rose'}><Icon name={c.backlogOk ? 'check' : 'x'} size={11} />{c.maxBacklogs === 0 ? 'No backlogs' : 'Max ' + c.maxBacklogs + ' backlogs'}</Badge>
              <Badge tone={c.eligible ? 'green' : 'rose'}>{c.eligible ? 'Eligible' : 'Not eligible'}</Badge>
            </div>

            <div className="mt-4 flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setOpen(open === c.id ? null : c.id)}>
                {open === c.id ? 'Hide requirements' : 'View requirements'}
              </Button>
              <Button size="sm" variant="quiet" onClick={() => navigate('/roadmap')}>Skills to improve</Button>
            </div>

            {open === c.id && (
              <div className="mt-4 rounded-xl border border-line bg-panel2/60 p-4">
                <div className="mb-2 text-[12.5px] font-semibold text-muted">Eligibility criteria</div>
                <ul className="space-y-1.5">
                  {c.criteria.map((x) => (
                    <li key={x} className="flex gap-2 text-[13px] text-muted">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted" />{x}
                    </li>
                  ))}
                </ul>
                {c.parts.filter((p) => !p.met).length > 0 && (
                  <>
                    <div className="mb-2 mt-4 text-[12.5px] font-semibold text-muted">Missing skills</div>
                    <div className="flex flex-wrap gap-1.5">
                      {c.parts.filter((p) => !p.met).map((p) => (
                        <Badge key={p.id} tone="amber">{p.name} {p.score === null ? 'not assessed' : '+' + (p.req - p.score) + '%'}</Badge>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>

      {list.length === 0 && (
        <Card className="p-10 text-center">
          <p className="text-[14px] font-semibold">No demo listing matches these filters</p>
          <p className="mt-1.5 text-[13px] text-muted">Lower the minimum match or clear the eligibility filter.</p>
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => { setRoleF('all'); setSkillF('all'); setMinMatch(0); setEligOnly(false); }}>
            Clear filters
          </Button>
        </Card>
      )}
    </div>
  );
}
