import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { roadmapApi } from '../lib/api.js';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { skillName } from '../data/skills.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';

const TIME_LIMIT = 10 * 60;
const DIFF_TONE  = { Easy: 'teal', Medium: 'amber', Hard: 'rose' };

export default function WeeklyAssessment() {
  const { week: weekParam } = useParams();
  const week     = parseInt(weekParam, 10);
  const navigate = useNavigate();
  const toast    = useToast();
  const { data } = useApp();

  const [status,     setStatus]     = useState(null);
  const [started,    setStarted]    = useState(false);
  const [total,      setTotal]      = useState(0);
  const [topics,     setTopics]     = useState([]);
  const [index,      setIndex]      = useState(0);
  const [questions,  setQuestions]  = useState({});
  const [answers,    setAnswers]    = useState({});
  const [left,       setLeft]       = useState(TIME_LIMIT);
  const [confirm,    setConfirm]    = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startTime,  setStartTime]  = useState(null);
  const [loading,    setLoading]    = useState(false);

  useEffect(() => {
    if (!data.useBackend) return;
    roadmapApi.checkpointStatus(week).then(setStatus).catch(() => {});
  }, [week, data.useBackend]);

  const begin = async () => {
    setLoading(true);
    try {
      const res = await roadmapApi.checkpointStart(week);
      setTotal(res.total);
      setTopics(res.topics || []);
      setQuestions({ 0: res.question });
      setIndex(0); setAnswers({}); setLeft(TIME_LIMIT); setStartTime(Date.now()); setStarted(true);
    } catch (e) { toast(e.message, 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [started]);

  const fetchQuestion = useCallback(async (idx) => {
    if (questions[idx]) { setIndex(idx); return; }
    setLoading(true);
    try {
      const { question } = await roadmapApi.checkpointQuestion(week, idx);
      setQuestions((q) => ({ ...q, [idx]: question }));
      setIndex(idx);
    } catch (e) { toast(e.message, 'error'); }
    finally { setLoading(false); }
  }, [questions, week, toast]);

  const finish = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const timeTaken = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
    try {
      const result = await roadmapApi.checkpointSubmit(week, { answers, timeTaken });
      navigate(`/roadmap/week/${week}/result`, { state: result });
    } catch (e) { toast(e.message, 'error'); setSubmitting(false); }
  }, [answers, week, navigate, startTime, submitting, toast]);

  useEffect(() => { if (started && left <= 0) finish(); }, [left, started, finish]);

  // ── Pre-start ──────────────────────────────────────────────────────────────
  if (!started) {
    if (!data.useBackend) {
      return (
        <Card className="p-8 text-center">
          <p className="text-muted">Weekly checkpoints require backend mode. Please log in.</p>
        </Card>
      );
    }
    return (
      <div>
        <SectionTitle
          title={`Week ${week} Checkpoint Assessment`}
          sub="Verify your learning before unlocking the next week."
        />
        <Card className="p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-3">
            {[['Questions', 10, '4 Easy · 4 Medium · 2 Hard'], ['Time limit', '10:00', 'auto-submits at zero'], ['Passing score', '70%', 'to unlock next week']].map(([a, b, c]) => (
              <div key={a}>
                <div className="text-[12.5px] font-semibold text-muted">{a}</div>
                <div className="mt-1 font-mono text-[24px] font-semibold">{b}</div>
                <div className="text-[12px] text-muted">{c}</div>
              </div>
            ))}
          </div>
          {status && (
            <div className="mt-5 rounded-xl border border-line bg-panel2 p-4">
              <p className="text-[13px] text-muted">
                {status.attemptCount > 0
                  ? `Previous attempts: ${status.attemptCount} · Last score: ${status.lastAttempt?.overall ?? '—'}%`
                  : 'No previous attempts for this week.'}
              </p>
              {status.checkpointPassed && (
                <p className="mt-1 text-[13px] text-teal font-semibold">✓ Already passed — retaking for practice.</p>
              )}
            </div>
          )}
          <div className="mt-5 space-y-1.5 text-[13px] text-muted">
            <p>· Questions are generated only from Week {week} topics.</p>
            <p>· Score 70% or above to unlock Week {week + 1}.</p>
            <p>· If you fail, review weak topics and retake — no permanent lock.</p>
          </div>
          <Button size="lg" className="mt-7" onClick={begin} disabled={loading || !status?.checkpointUnlocked}>
            {loading ? 'Generating questions…' : `Start Week ${week} Checkpoint`}
            {!loading && <Icon name="arrow" size={16} />}
          </Button>
          {status && !status.checkpointUnlocked && (
            <p className="mt-3 text-[12.5px] text-amber2">Complete at least 60% of Week {week} tasks to unlock this checkpoint.</p>
          )}
        </Card>
      </div>
    );
  }

  // ── Live question ──────────────────────────────────────────────────────────
  const q = questions[index];

  if (!q || loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          <p className="text-[13px] text-muted">Loading question…</p>
        </div>
      </div>
    );
  }

  const qId          = q._id || q.id;
  const answeredCount = Object.keys(answers).length;
  const diffTone     = DIFF_TONE[q.difficulty] || 'muted';
  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, left) % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center gap-2">
        <Badge tone="brand">Week {week} Checkpoint</Badge>
        <Badge tone="muted">{topics.slice(0, 3).join(' · ')}{topics.length > 3 ? ' …' : ''}</Badge>
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-muted">Question {index + 1} of {total}</div>
          <div className="mt-2 h-1.5 w-56 rounded-full bg-[#161E3A]">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: ((index + 1) / total) * 100 + '%' }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={left < 120 ? 'rose' : 'muted'}><Icon name="clock" size={12} /><span className="font-mono">{mm}:{ss}</span></Badge>
          <Badge>{answeredCount} answered</Badge>
        </div>
      </div>

      <Card className="p-6 sm:p-7" key={qId}>
        <div className="mb-4 flex flex-wrap gap-2">
          <Badge tone="brand">{skillName(q.skill)}</Badge>
          <Badge tone={diffTone}>{q.difficulty}</Badge>
          <Badge>{q.type === 'code' ? 'Code output' : q.type === 'scenario' ? 'Scenario' : 'Multiple choice'}</Badge>
          <Badge>{q.topic}</Badge>
        </div>
        <h2 className="text-[17px] font-bold leading-snug">{q.question || q.q}</h2>
        {q.code && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-[#0A0F22] p-4 font-mono text-[12.5px] leading-relaxed text-indigo-100">{q.code}</pre>
        )}
        <div className="mt-5 space-y-2.5">
          {(q.options || []).map((o, i) => {
            const on = answers[qId] === i;
            return (
              <button key={i} onClick={() => setAnswers((a) => ({ ...a, [qId]: i }))}
                className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${on ? 'border-brand bg-brand/12' : 'border-line bg-panel2 hover:border-brand/40'}`}>
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg font-mono text-[11.5px] font-semibold ${on ? 'bg-brand text-white' : 'bg-white/5 text-muted'}`}>
                  {'ABCD'[i]}
                </span>
                <span className="text-[13.5px] leading-relaxed">{o}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-7 flex items-center justify-between gap-3 border-t border-line pt-5">
          <Button variant="quiet" onClick={() => fetchQuestion(index - 1)} disabled={index === 0}><Icon name="back" size={15} />Previous</Button>
          <div className="flex gap-2">
            {index < total - 1 && (
              <Button variant="ghost" onClick={() => fetchQuestion(index + 1)}>Next<Icon name="arrow" size={15} /></Button>
            )}
            {index === total - 1 && (
              <Button onClick={() => setConfirm(true)} disabled={submitting}>Submit checkpoint</Button>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {Array.from({ length: total }, (_, i) => {
          const qAtI = questions[i];
          const qIdAtI = qAtI ? (qAtI._id || qAtI.id) : null;
          const answered = qIdAtI ? answers[qIdAtI] !== undefined : false;
          return (
            <button key={i} onClick={() => fetchQuestion(i)}
              className={`h-7 w-7 rounded-lg text-[11px] font-semibold transition-colors ${
                i === index ? 'bg-brand text-white' : answered ? 'bg-teal/20 text-teal' : 'bg-panel2 text-muted hover:bg-brand/20'
              }`}>
              {i + 1}
            </button>
          );
        })}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5">
          <Card className="w-full max-w-sm p-6">
            <h3 className="text-[17px] font-bold">Submit Week {week} Checkpoint?</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              You answered {answeredCount} of {total} questions. Score 70% or above to unlock Week {week + 1}.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="quiet" onClick={() => setConfirm(false)} disabled={submitting}>Keep reviewing</Button>
              <Button onClick={finish} disabled={submitting}>{submitting ? 'Submitting…' : 'Submit'}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
