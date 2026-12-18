import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { roleById } from '../data/roles.js';
import { skillName } from '../data/skills.js';
import { gapAnalysis, roleMatch } from '../lib/engine.js';
import { resumeApi } from '../lib/api.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import Meter from '../components/charts/Meter.jsx';
import Ring from '../components/charts/Ring.jsx';

function ResumeVerificationSummary({ summary, loading, error, onOpen, backend }) {
  return (
    <Card className="mt-5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">Resume Skill Verification</h3>
          <p className="mt-1 text-[12px] text-muted">Assessment-based interview readiness indicators from your saved resume versions.</p>
        </div>
        <Button size="sm" variant="ghost" onClick={onOpen}>Open verification<Icon name="arrow" size={14} /></Button>
      </div>
      {!backend ? (
        <p className="mt-3 text-[12px] text-muted">Connect your saved account to load verification progress.</p>
      ) : loading ? (
        <p className="mt-3 text-[12px] text-muted">Loading saved verification results…</p>
      ) : error ? (
        <p className="mt-3 text-[12px] text-rose2">{error}</p>
      ) : summary ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Skills assessed', summary.totalResumeSkillsAssessed],
              ['Demonstrated', summary.demonstrated.length],
              ['Needs improvement', summary.needsImprovement.length],
              ['Not yet demonstrated', summary.notYetDemonstrated.length],
            ].map(([label, count]) => <div key={label} className="rounded-xl border border-line bg-panel2 p-3">
              <div className="text-[11px] text-muted">{label}</div><div className="mt-1 font-mono text-lg font-semibold">{count}</div>
            </div>)}
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-muted">
            <span>Interview readiness progress: {summary.readinessProgress === null ? 'Not assessed' : `${summary.readinessProgress}% average`}</span>
            <span>Latest assessment: {summary.latestAssessmentDate ? new Date(summary.latestAssessmentDate).toLocaleDateString() : 'Not yet'}</span>
          </div>
          <p className="mt-2 text-[10.5px] text-muted">{summary.disclaimer}</p>
        </>
      ) : <p className="mt-3 text-[12px] text-muted">No confirmed resume skills or completed verification attempts yet.</p>}
    </Card>
  );
}

export default function Dashboard() {
  const { data, latest, hasAssessment } = useApp();
  const navigate = useNavigate();
  const [verificationSummary, setVerificationSummary] = useState(null);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const role = roleById(data.profile.role);

  useEffect(() => {
    let active = true;
    if (!data.useBackend) return () => { active = false; };
    setVerificationLoading(true);
    setVerificationError('');
    resumeApi.verificationDashboard()
      .then((summary) => { if (active) setVerificationSummary(summary); })
      .catch((error) => { if (active) setVerificationError(error.message); })
      .finally(() => { if (active) setVerificationLoading(false); });
    return () => { active = false; };
  }, [data.useBackend]);

  const stages = [
    { label: 'Profile setup', done: data.setupDone },
    { label: 'Skills added', done: data.skills.length >= 3 },
    { label: 'Skill assessment', done: hasAssessment },
    { label: 'AI skill analysis', done: hasAssessment, lock: !hasAssessment },
    { label: 'Job matching', done: hasAssessment, lock: !hasAssessment },
    { label: 'Personalised roadmap', done: !!data.roadmap, lock: !hasAssessment },
  ];
  const completion = Math.round((stages.filter((s) => s.done).length / stages.length) * 100);

  if (!hasAssessment) {
    return (
      <div>
        <SectionTitle
          title={`Welcome, ${data.user?.name?.split(' ')[0] || 'student'}`}
          sub="Your profile is saved. One assessment stands between you and the rest of the platform."
        />
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[13px] font-semibold text-muted">Placement profile completion</div>
                <div className="mt-1 font-mono text-[28px] font-semibold">{completion}%</div>
              </div>
              <Badge tone="amber"><Icon name="clock" size={12} />Assessment pending</Badge>
            </div>
            <div className="mt-4 h-2.5 rounded-full bg-[#161E3A]">
              <div className="growx h-full rounded-full bg-brand" style={{ width: completion + '%' }} />
            </div>
            <div className="mt-6 space-y-2.5">
              {stages.map((s) => (
                <div key={s.label} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${s.done ? 'border-teal/25 bg-teal/[0.06]' : s.lock ? 'border-line bg-panel2/50' : 'border-amber2/25 bg-amber2/[0.06]'}`}>
                  <span className={`grid h-7 w-7 place-items-center rounded-lg ${s.done ? 'bg-teal/15 text-teal' : s.lock ? 'bg-white/5 text-muted' : 'bg-amber2/15 text-amber2'}`}>
                    <Icon name={s.done ? 'check' : s.lock ? 'lock' : 'clock'} size={14} />
                  </span>
                  <span className="flex-1 text-[13.5px] font-semibold">{s.label}</span>
                  <span className="text-[12px] text-muted">{s.done ? 'Done' : s.lock ? 'Locked until assessment' : 'Pending'}</span>
                </div>
              ))}
            </div>
            <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={() => navigate('/assessment')}>
              Start skill assessment<Icon name="arrow" size={16} />
            </Button>
          </Card>

          <div className="space-y-5">
            <Card className="p-5">
              <div className="text-[13px] font-semibold text-muted">Target role</div>
              <div className="mt-1 text-[16px] font-bold">{role.name}</div>
              <p className="mt-1.5 text-[12.5px] text-muted">{role.blurb}</p>
              <div className="mt-4 space-y-2.5">
                {Object.entries(role.req).slice(0, 5).map(([id, v]) => (
                  <div key={id} className="flex items-center justify-between text-[12.5px]">
                    <span className="text-muted">{skillName(id)}</span>
                    <span className="font-mono text-muted/80">needs {v}%</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <div className="mb-2 text-[13px] font-semibold text-muted">Self-declared skills</div>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s) => <Badge key={s}>{skillName(s)}</Badge>)}
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted/70">Declared only. No proficiency has been measured yet.</p>
            </Card>
          </div>
        </div>
        <ResumeVerificationSummary
          summary={verificationSummary}
          loading={verificationLoading}
          error={verificationError}
          backend={data.useBackend}
          onOpen={() => navigate('/resume')}
        />
      </div>
    );
  }

  // Post-assessment dashboard
  const latestSkills = latest.skills instanceof Map ? Object.fromEntries(latest.skills) : (latest.skills || {});
  const latestAttempt = { ...latest, skills: latestSkills };
  const match = roleMatch(latestAttempt, data.profile.role);
  const gaps = gapAnalysis(latestAttempt, data.profile.role, data.skills).filter((g) => g.inRole && g.assessed);
  const weak = gaps.filter((g) => g.gap > 0).slice(0, 3);
  const done = Object.values(data.doneTasks).filter(Boolean).length;
  const totalTasks = data.roadmap ? data.roadmap.weeks.reduce((s, w) => s + w.tasks.length, 0) : 0;

  return (
    <div>
      <SectionTitle
        title={`Welcome back, ${data.user?.name?.split(' ')[0] || 'student'}`}
        sub={`Everything below is computed from your ${data.attempts.length > 1 ? 'latest of ' + data.attempts.length + ' attempts' : 'assessment'} against the ${role.name} benchmark.`}
        right={<Button variant="ghost" size="sm" onClick={() => navigate('/assessment')}><Icon name="refresh" size={15} />Take assessment again</Button>}
      />

      <div className="grid gap-5 md:grid-cols-3">
        <Card className="flex items-center gap-5 p-5">
          <Ring value={latest.overall} size={110} label="assessment" tone={latest.overall >= 70 ? 'teal' : latest.overall >= 50 ? 'amber' : 'rose'} />
          <div>
            <div className="text-[13px] font-semibold text-muted">Overall score</div>
            <div className="mt-1 text-[13px] text-muted">{latest.correct} of {latest.questions} correct</div>
            <div className="mt-2"><Badge tone={latest.overall >= 70 ? 'teal' : 'amber'}>Difficulty-weighted</Badge></div>
          </div>
        </Card>
        <Card className="flex items-center gap-5 p-5">
          <Ring value={match.match} size={110} label="role fit" tone={match.match >= 70 ? 'teal' : 'amber'} />
          <div>
            <div className="text-[13px] font-semibold text-muted">Profile match</div>
            <div className="mt-1 text-[14px] font-bold">{role.name}</div>
            <div className="mt-1 text-[12px] text-muted">Based on the current assessment.</div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-[13px] font-semibold text-muted">Roadmap progress</div>
          <div className="mt-2 font-mono text-[26px] font-semibold">{done}<span className="text-[15px] text-muted">/{totalTasks || '—'}</span></div>
          <div className="mt-3 h-2 rounded-full bg-[#161E3A]">
            <div className="h-full rounded-full bg-teal transition-all" style={{ width: totalTasks ? (done / totalTasks) * 100 + '%' : '0%' }} />
          </div>
          <Button variant="quiet" size="sm" className="mt-3 px-0" onClick={() => navigate('/roadmap')}>Open roadmap<Icon name="arrow" size={14} /></Button>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <div className="mb-5 text-[15px] font-bold">Skill scores against {role.name} requirements</div>
          <div className="space-y-4">
            {gaps.slice(0, 6).map((g) => <Meter key={g.id} name={skillName(g.id) || g.id} value={g.score} required={g.required} note={g.status} />)}
          </div>
          <ResumeVerificationSummary
            summary={verificationSummary}
            loading={verificationLoading}
            error={verificationError}
            backend={data.useBackend}
            onOpen={() => navigate('/resume')}
          />
          <Button variant="quiet" size="sm" className="mt-5 px-0" onClick={() => navigate('/gaps')}>Full gap analysis<Icon name="arrow" size={14} /></Button>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-3 text-[15px] font-bold">Priority areas</div>
            {weak.length === 0 ? (
              <p className="text-[13px] text-muted">No skill is below its target for this role.</p>
            ) : (
              weak.map((g) => (
                <div key={g.id} className="mb-3 flex items-center justify-between rounded-xl border border-line bg-panel2/60 px-3.5 py-2.5">
                  <span className="text-[13.5px] font-semibold">{skillName(g.id) || g.id}</span>
                  <span className="font-mono text-[12.5px] text-rose2">{g.gap}% below</span>
                </div>
              ))
            )}
            <Button variant="quiet" size="sm" className="px-0" onClick={() => navigate('/analysis')}>Read AI analysis<Icon name="arrow" size={14} /></Button>
          </Card>
          <Card className="p-5">
            <div className="mb-3 text-[15px] font-bold">Difficulty performance</div>
            <div className="space-y-3">
              {['basic', 'intermediate', 'advanced'].map((k) =>
                latest.difficulty?.[k] === null ? null : (
                  <Meter key={k} name={k[0].toUpperCase() + k.slice(1)} value={latest.difficulty?.[k]} />
                )
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
