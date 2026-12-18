import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { skillName } from '../data/skills.js';
import { projectedScores } from '../lib/engine.js';
import { progressApi } from '../lib/api.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import Badge from '../components/ui/Badge.jsx';
import { HEX, toneFor } from '../components/ui/tokens.js';
import Bars from '../components/charts/Bars.jsx';
import Compare from '../components/charts/Compare.jsx';
import Trend from '../components/charts/Trend.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

const attemptDate = (a) => a.createdAt || a.date || new Date().toISOString();

const norm = (a) => ({
  ...a,
  skills:     a.skills instanceof Map ? Object.fromEntries(a.skills) : (a.skills || {}),
  topics:     a.topics instanceof Map ? Object.fromEntries(a.topics) : (a.topics || {}),
  difficulty: a.difficulty || {},
});

export default function Progress() {
  const { data, latest, first } = useApp();
  const navigate = useNavigate();

  const [progressData, setProgressData] = useState(null);
  const [loadingProgress, setLoadingProgress] = useState(false);

  useEffect(() => {
    if (!data.useBackend || !latest) return;
    setLoadingProgress(true);
    progressApi.get()
      .then(setProgressData)
      .catch(() => {})
      .finally(() => setLoadingProgress(false));
  }, [data.useBackend, latest]);

  if (!latest) return <LockedNotice title="Progress tracking" />;

  const attempts    = data.attempts;
  const multi       = attempts.length > 1;
  const latestNorm  = norm(latest);
  const firstNorm   = first ? norm(first) : null;

  const projected   = projectedScores(latestNorm, data.roadmap, data.doneTasks);
  const allTasks    = data.roadmap ? data.roadmap.weeks.flatMap((w) => w.tasks) : [];
  const doneTasks   = allTasks.filter((t) => data.doneTasks[t.id]);
  const hours       = Math.round((doneTasks.reduce((s, t) => s + t.minutes, 0) * 7) / 60);

  const compareRows = multi
    ? Object.keys(latestNorm.skills)
        .filter((k) => firstNorm?.skills[k] !== undefined)
        .map((k) => ({ name: skillName(k), before: firstNorm.skills[k], after: latestNorm.skills[k] }))
    : Object.keys(projected).map((k) => ({ name: skillName(k), before: latestNorm.skills[k] ?? 0, after: projected[k] }));

  const weekly = data.roadmap
    ? data.roadmap.weeks.map((w) => ({
        name:  'W' + w.week,
        value: Math.round((w.tasks.filter((t) => data.doneTasks[t.id]).length / w.tasks.length) * 100),
      }))
    : [];

  // Build checkpoint trend from real API data
  const checkpointTrend = progressData
    ? [
        ...attempts.map((a, i) => ({ label: `Attempt ${i + 1}`, value: a.overall })),
        ...[1, 2, 3, 4]
          .filter((w) => progressData.weeklyCheckpoints?.[w])
          .map((w) => ({ label: `Wk ${w} Check`, value: progressData.weeklyCheckpoints[w].overall })),
      ]
    : attempts.map((a, i) => ({ label: 'Attempt ' + (i + 1), value: a.overall }));

  // Skill progression from real API
  const skillProgression = progressData?.skillProgression || null;

  return (
    <div>
      <SectionTitle
        title="Progress tracking"
        sub={multi
          ? 'Comparing your first attempt with the latest — the before-and-after of your study plan.'
          : 'Completed roadmap work produces a projected score. Retake the assessment to replace projections with real results.'}
        right={
          <Button variant="ghost" size="sm" onClick={() => navigate('/assessment')}>
            <Icon name="refresh" size={15} />Take assessment again
          </Button>
        }
      />

      {/* Summary cards */}
      <div className="grid gap-5 md:grid-cols-4">
        <Card className="p-5">
          <div className="text-[12.5px] font-semibold text-muted">First assessment</div>
          <div className="mt-1 font-mono text-[26px] font-semibold">{firstNorm?.overall ?? latestNorm.overall}%</div>
          <div className="text-[11.5px] text-muted">{new Date(attemptDate(first || latest)).toLocaleDateString()}</div>
        </Card>

        <Card className="p-5">
          <div className="text-[12.5px] font-semibold text-muted">{multi ? 'Latest assessment' : 'Current measured'}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-[26px] font-semibold">{latestNorm.overall}%</span>
            {multi && firstNorm && (
              <span className={`font-mono text-[13px] ${latestNorm.overall >= firstNorm.overall ? 'text-teal' : 'text-rose2'}`}>
                {latestNorm.overall - firstNorm.overall >= 0 ? '+' : ''}{latestNorm.overall - firstNorm.overall}
              </span>
            )}
          </div>
          <div className="text-[11.5px] text-muted">{attempts.length} attempt{attempts.length > 1 ? 's' : ''} recorded</div>
        </Card>

        <Card className="p-5">
          <div className="text-[12.5px] font-semibold text-muted">Roadmap tasks completed</div>
          <div className="mt-1 font-mono text-[26px] font-semibold">
            {doneTasks.length}<span className="text-[15px] text-muted">/{allTasks.length || '—'}</span>
          </div>
          <div className="text-[11.5px] text-muted">across 4 weeks</div>
        </Card>

        <Card className="p-5">
          <div className="text-[12.5px] font-semibold text-muted">Study hours logged</div>
          <div className="mt-1 font-mono text-[26px] font-semibold">{hours}</div>
          <div className="text-[11.5px] text-muted">from completed blocks</div>
        </Card>
      </div>

      {/* Weekly checkpoint scores (real data) */}
      {progressData?.weeklyCheckpoints && Object.keys(progressData.weeklyCheckpoints).length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((w) => {
            const cp = progressData.weeklyCheckpoints[w];
            return (
              <Card key={w} className="p-4">
                <div className="text-[12px] font-semibold text-muted">Week {w} Checkpoint</div>
                {cp ? (
                  <>
                    <div className="mt-1 font-mono text-[22px] font-semibold" style={{ color: HEX[toneFor(cp.overall)] }}>
                      {cp.overall}%
                    </div>
                    <Badge tone={cp.passed ? 'teal' : 'rose'} className="mt-1">
                      {cp.passed ? 'Passed' : 'Not passed'}
                    </Badge>
                  </>
                ) : (
                  <div className="mt-1 text-[13px] text-muted">Not attempted</div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Score trend — includes checkpoints if available */}
        <Card className="p-6">
          <div className="mb-1 text-[15px] font-bold">Score progression</div>
          <p className="mb-4 text-[12.5px] text-muted">
            {progressData ? 'Baseline assessments + weekly checkpoint scores.' : 'Overall score per attempt.'}
          </p>
          {loadingProgress
            ? <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" /></div>
            : <Trend points={checkpointTrend} />
          }
          {checkpointTrend.length < 2 && (
            <p className="mt-2 text-[12.5px] text-muted">Complete weekly checkpoints to see your progression here.</p>
          )}
        </Card>

        {/* Skill comparison */}
        <Card className="p-6">
          <div className="mb-1 text-[15px] font-bold">{multi ? 'Skill improvement' : 'Projected improvement'}</div>
          <p className="mb-5 text-[12.5px] text-muted">
            {multi
              ? 'First attempt vs latest attempt, per skill.'
              : 'Estimated from completed roadmap blocks. Not measured until you re-assess.'}
          </p>
          {compareRows.length
            ? <Compare rows={compareRows} />
            : <p className="text-[13px] text-muted">Complete some roadmap tasks or retake the assessment to see movement here.</p>}
        </Card>
      </div>

      {/* Skill progression from checkpoints (real data) */}
      {skillProgression && Object.keys(skillProgression).length > 0 && (
        <Card className="mt-5 p-6">
          <div className="mb-1 text-[15px] font-bold">Skill progression over time</div>
          <p className="mb-4 text-[12.5px] text-muted">Skill scores across baseline and weekly checkpoint assessments.</p>
          <div className="space-y-4">
            {Object.entries(skillProgression).slice(0, 6).map(([skill, points]) => (
              <div key={skill}>
                <div className="mb-2 text-[13px] font-semibold">{skillName(skill)}</div>
                <div className="flex items-end gap-2">
                  {points.filter((p) => p.value !== null).map((p, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div className="font-mono text-[11px] text-muted">{p.value}%</div>
                      <div
                        className="w-10 rounded-t bg-brand/70 transition-all"
                        style={{ height: Math.max(4, (p.value / 100) * 60) + 'px' }}
                      />
                      <div className="text-[10px] text-muted">{p.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Weekly roadmap completion */}
      {data.roadmap && (
        <Card className="mt-5 p-6">
          <div className="mb-1 text-[15px] font-bold">Weekly roadmap completion</div>
          <p className="mb-5 text-[12.5px] text-muted">Share of each week's blocks marked complete.</p>
          <Bars data={weekly} tone="brand" height={170} />
        </Card>
      )}

      {/* Attempt history table */}
      <Card className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left">
          <thead>
            <tr className="border-b border-line text-[11.5px] font-semibold text-muted">
              <th className="px-5 py-3.5">Attempt</th>
              <th className="px-5 py-3.5">Date</th>
              <th className="px-5 py-3.5">Questions</th>
              <th className="px-5 py-3.5">Correct</th>
              <th className="px-5 py-3.5">Overall</th>
              <th className="px-5 py-3.5">Hard accuracy</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a, i) => {
              const d = a.difficulty || {};
              const hardScore = d.hard ?? d.advanced;
              return (
                <tr key={a._id || a.id || i} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3.5 text-[13.5px] font-semibold">
                    Attempt {i + 1}{i === attempts.length - 1 && attempts.length > 1 ? ' (latest)' : ''}
                  </td>
                  <td className="px-5 py-3.5 text-[13px] text-muted">{new Date(attemptDate(a)).toLocaleString()}</td>
                  <td className="px-5 py-3.5 font-mono text-[13px] text-muted">{a.questions}</td>
                  <td className="px-5 py-3.5 font-mono text-[13px] text-muted">{a.correct}</td>
                  <td className="px-5 py-3.5 font-mono text-[13px]" style={{ color: HEX[toneFor(a.overall)] }}>{a.overall}%</td>
                  <td className="px-5 py-3.5 font-mono text-[13px] text-muted">
                    {hardScore === null || hardScore === undefined ? '—' : hardScore + '%'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
