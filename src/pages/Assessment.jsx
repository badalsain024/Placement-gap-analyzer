import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { skillName } from '../data/skills.js';
import { assessableSkills, assessmentLength, pickNextQuestion, scoreAttempt } from '../lib/engine.js';
import { qById, LEVEL_NAME } from '../data/questions.js';
import { assessmentApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';

const TIME_LIMIT = 15 * 60;
const DIFF_TONE  = { Easy: 'teal', Medium: 'amber', Hard: 'rose', 1: 'teal', 2: 'amber', 3: 'rose' };

export default function Assessment() {
  const { data, update, hasAssessment, refreshFromBackend } = useApp();
  const navigate  = useNavigate();
  const toast     = useToast();

  const [started,    setStarted]    = useState(false);
  const [total,      setTotal]      = useState(0);
  const [index,      setIndex]      = useState(0);
  const [questions,  setQuestions]  = useState({}); // index -> question
  const [answers,    setAnswers]    = useState({});  // questionId -> selectedOption
  const [left,       setLeft]       = useState(TIME_LIMIT);
  const [confirm,    setConfirm]    = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [startTime,  setStartTime]  = useState(null);
  const [loading,    setLoading]    = useState(false);

  // ── Offline state (mirrors old engine) ────────────────────────────────────
  const [served,     setServed]     = useState([]);

  // ── Begin ──────────────────────────────────────────────────────────────────
  const begin = async () => {
    if (data.useBackend) {
      setLoading(true);
      try {
        const { total: t, question, index: i } = await assessmentApi.start();
        setTotal(t);
        setQuestions({ [i]: question });
        setIndex(0); setAnswers({}); setLeft(TIME_LIMIT); setStartTime(Date.now()); setStarted(true);
      } catch (e) { toast(e.message, 'error'); }
      finally { setLoading(false); }
    } else {
      const firstQ = pickNextQuestion([], {}, data.skills);
      if (!firstQ) return;
      const t = assessmentLength(data.skills);
      setTotal(t);
      setServed([firstQ]); setIndex(0); setAnswers({}); setLeft(TIME_LIMIT); setStartTime(Date.now()); setStarted(true);
    }
  };

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [started]);

  // ── Fetch question by index (backend) ─────────────────────────────────────
  const fetchQuestion = useCallback(async (idx) => {
    if (questions[idx]) { setIndex(idx); return; }
    setLoading(true);
    try {
      const { question } = await assessmentApi.question(idx);
      setQuestions((q) => ({ ...q, [idx]: question }));
      setIndex(idx);
    } catch (e) { toast(e.message, 'error'); }
    finally { setLoading(false); }
  }, [questions, toast]);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const finish = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    const timeTaken = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
    try {
      if (data.useBackend) {
        const { attempt } = await assessmentApi.submit({ answers, timeTaken });
        const norm = {
          ...attempt,
          id:     attempt._id,
          skills: attempt.skills instanceof Object ? Object.fromEntries(Object.entries(attempt.skills)) : attempt.skills,
          topics: attempt.topics instanceof Object ? Object.fromEntries(Object.entries(attempt.topics)) : attempt.topics,
        };
        update((p) => ({ ...p, attempts: [...p.attempts, norm] }));
        await refreshFromBackend();
        toast('Assessment submitted! View your results.', 'success');
      } else {
        const attempt = scoreAttempt(served, answers);
        update((p) => ({ ...p, attempts: [...p.attempts, attempt] }));
        toast('Assessment submitted!', 'success');
      }
      navigate('/result');
    } catch (e) { toast(e.message, 'error'); setSubmitting(false); }
  }, [answers, served, data.useBackend, update, navigate, refreshFromBackend, startTime, submitting, toast]);

  useEffect(() => { if (started && left <= 0) finish(); }, [left, started, finish]);

  // ── Navigate questions ─────────────────────────────────────────────────────
  const goTo = async (idx) => {
    if (idx < 0 || idx >= total) return;
    if (data.useBackend) {
      await fetchQuestion(idx);
    } else {
      if (idx < served.length) { setIndex(idx); return; }
      const nextId = pickNextQuestion(served, answers, data.skills);
      if (!nextId) return;
      setServed((s) => [...s, nextId]);
      setIndex(idx);
    }
  };

  // ── Pre-start ──────────────────────────────────────────────────────────────
  if (!started) {
    const pool = assessableSkills(data.skills);
    const uncovered = data.skills.filter((s) => !pool.includes(s));
    return (
      <div>
        <SectionTitle
          title={hasAssessment ? 'Take the assessment again' : 'Skill assessment'}
          sub="15 adaptive questions across Easy, Medium and Hard difficulty — drawn from your profile skills."
        />
        <Card className="p-6 sm:p-8">
          <div className="grid gap-6 sm:grid-cols-3">
            {[['Questions', 15, '5 Easy · 5 Medium · 5 Hard'], ['Time limit', '15:00', 'auto-submits at zero'], ['Skills covered', pool.length, 'from your profile']].map(([a, b, c]) => (
              <div key={a}>
                <div className="text-[12.5px] font-semibold text-muted">{a}</div>
                <div className="mt-1 font-mono text-[24px] font-semibold">{b}</div>
                <div className="text-[12px] text-muted">{c}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-1.5 border-t border-line pt-5">
            {pool.map((s) => <Badge key={s} tone="brand">{skillName(s)}</Badge>)}
          </div>
          {uncovered.length > 0 && <p className="mt-3 text-[12.5px] text-muted">{uncovered.map(skillName).join(', ')} not covered by the current question bank.</p>}
          <div className="mt-6 space-y-2 text-[13px] text-muted">
            <p>· Fresh questions generated each attempt — no two assessments are identical.</p>
            <p>· Correct answers are never sent to the browser — all scoring is server-side.</p>
            <p>· You can navigate back to review and change answers before submitting.</p>
            {data.useBackend && <p className="text-teal">· Backend mode active — questions served securely from server.</p>}
          </div>
          <Button size="lg" className="mt-7" onClick={begin} disabled={loading}>
            {loading ? 'Generating questions…' : hasAssessment ? 'Start re-assessment' : 'Start assessment'}
            {!loading && <Icon name="arrow" size={16} />}
          </Button>
          {hasAssessment && <p className="mt-3 text-[12.5px] text-muted">Your previous attempt is kept. Both are compared on the progress page.</p>}
        </Card>
      </div>
    );
  }

  // ── Live question ──────────────────────────────────────────────────────────
  const q = data.useBackend ? questions[index] : (served[index] ? qById(served[index]) : null);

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

  const qId          = data.useBackend ? q._id || q.id : q.id;
  const answeredCount = data.useBackend
    ? Object.keys(answers).length
    : served.filter((id) => answers[id] !== undefined).length;
  const diffTone     = DIFF_TONE[q.difficulty] || DIFF_TONE[q.level] || 'muted';
  const diffLabel    = q.difficulty || LEVEL_NAME?.[q.level] || '';
  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, left) % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-3xl">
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
          {diffLabel && <Badge tone={diffTone}>{diffLabel}</Badge>}
          <Badge>{q.type === 'code' ? 'Code output' : q.type === 'scenario' ? 'Scenario' : 'Multiple choice'}</Badge>
          <Badge>{q.topic}</Badge>
        </div>
        <h2 className="text-[17px] font-bold leading-snug">{q.question || q.q}</h2>
        {q.code && (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-[#0A0F22] p-4 font-mono text-[12.5px] leading-relaxed text-indigo-100">{q.code}</pre>
        )}
        <div className="mt-5 space-y-2.5">
          {(q.options || q.opts || []).map((o, i) => {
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
          <Button variant="quiet" onClick={() => goTo(index - 1)} disabled={index === 0}><Icon name="back" size={15} />Previous</Button>
          <div className="flex gap-2">
            {index < total - 1 && (
              <Button variant="ghost" onClick={() => goTo(index + 1)}>Next<Icon name="arrow" size={15} /></Button>
            )}
            {index === total - 1 && (
              <Button onClick={() => setConfirm(true)} disabled={submitting}>Submit assessment</Button>
            )}
          </div>
        </div>
      </Card>

      {/* Question navigator dots */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {Array.from({ length: total }, (_, i) => {
          const qAtI = data.useBackend ? questions[i] : (served[i] ? qById(served[i]) : null);
          const qIdAtI = qAtI ? (qAtI._id || qAtI.id) : null;
          const answered = qIdAtI ? answers[qIdAtI] !== undefined : false;
          return (
            <button key={i} onClick={() => goTo(i)}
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
            <h3 className="text-[17px] font-bold">Submit assessment?</h3>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              You answered {answeredCount} of {total} questions. Unanswered questions are scored as incorrect.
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
