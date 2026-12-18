import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { roleById } from '../data/roles.js';
import { skillName } from '../data/skills.js';
import { aiNarrative, gapAnalysis } from '../lib/engine.js';
import { analysisApi } from '../lib/api.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import Meter from '../components/charts/Meter.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

const AI_STEPS = ['Analysing assessment performance…', 'Identifying knowledge gaps…', 'Comparing skills with job requirements…', 'Generating personalised recommendations…'];

export default function AIAnalysis() {
  const { data, latest } = useApp();
  const navigate = useNavigate();
  const [phase, setPhase] = useState(0);
  const [done, setDone] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  useEffect(() => {
    if (!latest) return;
    const timers = AI_STEPS.map((_, i) => setTimeout(() => setPhase(i + 1), (i + 1) * 650));
    const end = setTimeout(async () => {
      if (data.useBackend) {
        try {
          const { analysis: a } = await analysisApi.get();
          setAnalysis(a);
        } catch {
          setAnalysis(null); // fall through to local
        }
      }
      setDone(true);
    }, AI_STEPS.length * 650 + 400);
    return () => { timers.forEach(clearTimeout); clearTimeout(end); };
  }, [latest, data.useBackend]);

  if (!latest) return <LockedNotice title="AI skill analysis" />;

  const role = roleById(data.profile.role);
  const latestSkills = latest.skills instanceof Map ? Object.fromEntries(latest.skills) : (latest.skills || {});
  const latestAttempt = { ...latest, skills: latestSkills };

  // Use backend analysis or fall back to local engine
  const lines = analysis?.narrative || aiNarrative(latestAttempt, data.profile, data.skills);
  const gaps = analysis?.gaps || gapAnalysis(latestAttempt, data.profile.role, data.skills);
  const inRole = gaps.filter((g) => g.inRole);
  const strong = inRole.filter((g) => g.assessed && g.status === 'Strong');
  const weak = inRole.filter((g) => g.assessed && g.status !== 'Strong');

  if (!done) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-brand/12 text-brand">
            <Icon name="brain" size={30} className="spin" />
          </div>
          <h2 className="text-[19px] font-bold">Analysing your results</h2>
          <p className="mt-1.5 text-[13px] text-muted">Reading {latest.questions} answers against the {role.name} requirement set.</p>
          <div className="mt-7 space-y-3 text-left">
            {AI_STEPS.map((s, i) => (
              <div key={s} className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${i < phase ? 'border-teal/25 bg-teal/[0.06]' : 'border-line bg-panel2/50'}`}>
                <span className={`grid h-6 w-6 place-items-center rounded-lg ${i < phase ? 'bg-teal/15 text-teal' : 'bg-white/5 text-muted'}`}>
                  {i < phase ? <Icon name="check" size={13} /> : <i className="pulse-dot h-2 w-2 rounded-full bg-muted" />}
                </span>
                <span className={`text-[13px] ${i < phase ? 'text-ink' : 'text-muted'}`}>{s}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle
        title="AI skill analysis"
        sub={`Generated from your ${latest.questions}-question attempt and your target role.`}
        right={
          <div className="flex items-center gap-2">
            {analysis?.aiGenerated && <Badge tone="teal"><Icon name="spark" size={12} />AI generated</Badge>}
            <Badge tone="brand"><Icon name="spark" size={12} />{role.name}</Badge>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2 text-[15px] font-bold">
            <Icon name="brain" size={17} className="text-indigo-300" />
            Analysis summary
          </div>
          <div className="space-y-3.5">
            {lines.map((l, i) => (
              <p key={i} className="rise text-[14px] leading-relaxed text-ink/90" style={{ animationDelay: i * 0.08 + 's' }}>{l}</p>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
            <Button size="sm" onClick={() => navigate('/gaps')}>See detailed skill gaps<Icon name="arrow" size={14} /></Button>
            <Button size="sm" variant="ghost" onClick={() => navigate('/roles')}>Job role matching</Button>
            <Button size="sm" variant="ghost" onClick={() => navigate('/roadmap')}>Build my roadmap</Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-3.5 text-[14px] font-bold">What is working</div>
            {strong.length ? strong.map((g) => (
              <div key={g.id} className="mb-3">
                <Meter name={skillName(g.id) || g.id} value={g.score} required={g.required} note="at or above target" />
              </div>
            )) : <p className="text-[13px] text-muted">No skill has cleared its target for this role yet.</p>}
          </Card>
          <Card className="p-5">
            <div className="mb-3.5 text-[14px] font-bold">What is holding you back</div>
            {weak.length ? weak.slice(0, 4).map((g) => (
              <div key={g.id} className="mb-3">
                <Meter name={skillName(g.id) || g.id} value={g.score} required={g.required} note={g.assessed ? g.gap + '% below target' : 'not assessed'} />
              </div>
            )) : <p className="text-[13px] text-muted">Nothing below target.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
