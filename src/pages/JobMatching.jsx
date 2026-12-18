import { useApp } from '../context/AppContext.jsx';
import { allRoleMatches } from '../lib/engine.js';
import Badge from '../components/ui/Badge.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import Ring from '../components/charts/Ring.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

export default function JobMatching() {
  const { data, latest } = useApp();
  if (!latest) return <LockedNotice title="Job role matching" />;

  const latestSkills = latest.skills instanceof Map ? Object.fromEntries(latest.skills) : (latest.skills || {});
  const latestAttempt = { ...latest, skills: latestSkills };
  const matches = allRoleMatches(latestAttempt);
  const target = data.profile.role;

  return (
    <div>
      <SectionTitle
        title="Job role matching"
        sub="Profile match across five common campus roles, based on the current assessment. This is a measure of skill coverage, not a prediction of hiring outcomes."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {matches.map((m) => {
          const missing = m.parts.filter((p) => !p.met);
          return (
            <Card key={m.role.id} className={`p-6 ${m.role.id === target ? 'border-brand/40' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-bold">{m.role.name}</h3>
                    {m.role.id === target && <Badge tone="brand">your target</Badge>}
                  </div>
                  <p className="mt-1 text-[12.5px] text-muted">{m.role.blurb}</p>
                </div>
                <Ring
                  value={m.match}
                  size={86}
                  stroke={9}
                  label="match"
                  tone={m.match >= 70 ? 'teal' : m.match >= 50 ? 'amber' : 'rose'}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-2.5">
                {m.parts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2">
                      <span className={p.met ? 'text-teal' : p.score === null ? 'text-muted' : 'text-amber2'}>
                        <Icon name={p.met ? 'check' : p.score === null ? 'x' : 'alert'} size={13} />
                      </span>
                      {p.name}
                    </span>
                    <span className="font-mono text-[12px] text-muted">
                      {p.score === null ? '—' : p.score + '/' + p.req}
                    </span>
                  </div>
                ))}
              </div>

              {missing.length > 0 && (
                <div className="mt-5 rounded-xl border border-line bg-panel2/60 p-4">
                  <div className="mb-2 text-[12.5px] font-semibold text-muted">Skills to improve before applying</div>
                  <div className="flex flex-wrap gap-1.5">
                    {missing.map((p) => (
                      <Badge key={p.id} tone={p.score === null ? 'muted' : 'amber'}>
                        {p.name} {p.score === null ? 'not assessed' : '+' + (p.req - p.score) + '%'}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <p className="mt-5 text-[12.5px] leading-relaxed text-muted/75">
        Match is the average of your score over the required level for each skill in the role, capped at 100% per skill.
        Skills you have not been assessed on count as zero coverage rather than being quietly excluded.
      </p>
    </div>
  );
}
