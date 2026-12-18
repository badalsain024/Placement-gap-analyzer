import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { roleById } from '../data/roles.js';
import { skillName } from '../data/skills.js';
import { gapAnalysis, subtopicBreakdown } from '../lib/engine.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { HEX, toneFor } from '../components/ui/tokens.js';
import Bars from '../components/charts/Bars.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

const STATUS_TONE = {
  Strong: 'teal',
  'Close to target': 'amber',
  'Needs improvement': 'rose',
  'Not assessed': 'muted',
};

export default function SkillGaps() {
  const { data, latest } = useApp();
  const navigate = useNavigate();
  const [openSkill, setOpenSkill] = useState(null);

  if (!latest) return <LockedNotice title="Skill gap analysis" />;

  const role = roleById(data.profile.role);
  const latestSkills = latest.skills instanceof Map ? Object.fromEntries(latest.skills) : (latest.skills || {});
  const latestTopics = latest.topics instanceof Map ? Object.fromEntries(latest.topics) : (latest.topics || {});
  const latestAttempt = { ...latest, skills: latestSkills, topics: latestTopics };
  const gaps = gapAnalysis(latestAttempt, data.profile.role, data.skills);
  const assessed = gaps.filter((g) => g.assessed);
  const firstGap = assessed.find((g) => g.gap > 0);
  const active = openSkill || (firstGap ? firstGap.id : assessed[0]?.id);
  const sub = active ? subtopicBreakdown(active, latestAttempt) : [];
  const activeGap = gaps.find((x) => x.id === active);
  const worst = [...sub].sort((a, b) => a.value - b.value).slice(0, 2).map((s) => s.name);

  return (
    <div>
      <SectionTitle
        title="Skill gap analysis"
        sub={`Self-declared skill, measured score and the ${role.name} requirement, side by side. The gap column is what the roadmap is built from.`}
      />

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-line text-[11.5px] font-semibold text-muted">
              <th className="px-5 py-3.5">Skill</th>
              <th className="px-5 py-3.5">Self-declared</th>
              <th className="px-5 py-3.5">Assessment</th>
              <th className="px-5 py-3.5">Required</th>
              <th className="px-5 py-3.5">Gap</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody>
            {gaps.map((g) => (
              <tr key={g.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-3.5 text-[13.5px] font-semibold">
                  {g.name}
                  {!g.inRole && <span className="ml-2 text-[11px] font-normal text-muted">outside role</span>}
                </td>
                <td className="px-5 py-3.5 text-[13px] text-muted">{g.declared ? 'Yes' : 'No'}</td>
                <td
                  className="px-5 py-3.5 font-mono text-[13px]"
                  style={{ color: g.assessed ? HEX[toneFor(g.score, g.required)] : '#8D9AC0' }}
                >
                  {g.assessed ? g.score + '%' : '—'}
                </td>
                <td className="px-5 py-3.5 font-mono text-[13px] text-muted">{g.required}%</td>
                <td className="px-5 py-3.5 font-mono text-[13px]">
                  {g.assessed ? (g.gap > 0 ? '-' + g.gap + '%' : '0%') : '—'}
                </td>
                <td className="px-5 py-3.5">
                  <Badge tone={STATUS_TONE[g.status]}>{g.status}</Badge>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {g.assessed && (
                    <Button variant="quiet" size="sm" onClick={() => setOpenSkill(g.id)}>
                      Topics
                      <Icon name="arrow" size={13} />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {active && activeGap && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <Card className="p-6">
            <div className="mb-1 text-[15px] font-bold">{skillName(active)} — topic breakdown</div>
            <p className="mb-5 text-[12.5px] text-muted">
              Topics marked measured come straight from your answers. The rest are estimates derived from your{' '}
              {skillName(active)} score using a fixed topic-difficulty curve, shown so the weak end of the subject is
              visible before you study it.
            </p>
            <Bars data={sub.map((s) => ({ name: s.name, value: s.value }))} height={210} />
            <div className="mt-5 space-y-2">
              {sub.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2">
                    {s.name}
                    <Badge tone={s.measured ? 'teal' : 'muted'}>{s.measured ? 'measured' : 'estimated'}</Badge>
                  </span>
                  <span className="font-mono" style={{ color: HEX[toneFor(s.value)] }}>
                    {s.value}%
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-3 text-[15px] font-bold">Why these topics are weak</div>
            <div className="space-y-3.5 text-[13.5px] leading-relaxed text-muted">
              <p>
                {activeGap.name} scored <span className="font-mono text-ink">{activeGap.score}%</span> against a{' '}
                <span className="font-mono text-ink">{activeGap.required}%</span> requirement for {role.name}
                {activeGap.gap > 0 ? `, a gap of ${activeGap.gap} points.` : ', which clears the bar.'}
              </p>
              <p>
                The weakest end of the subject is {worst.join(' and ')}. These topics build on everything before them,
                so they are the first place accuracy drops when the foundations are shaky — and the first thing an
                interviewer probes.
              </p>
              {activeGap.declared && activeGap.score < activeGap.required && (
                <p className="rounded-xl border border-amber2/25 bg-amber2/[0.07] p-3.5 text-amber2/90">
                  You listed {activeGap.name} as a known skill. The assessment places it below the level this role
                  screens for, which is exactly the mismatch this project is designed to surface.
                </p>
              )}
            </div>
            <Button size="sm" className="mt-5" onClick={() => navigate('/roadmap')}>
              Turn this into a study plan
              <Icon name="arrow" size={14} />
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
