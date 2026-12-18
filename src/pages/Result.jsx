import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { skillName } from '../data/skills.js';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import Bars from '../components/charts/Bars.jsx';
import Meter from '../components/charts/Meter.jsx';
import Ring from '../components/charts/Ring.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

export default function Result() {
  const { latest } = useApp();
  const navigate = useNavigate();
  if (!latest) return <LockedNotice title="Assessment result" />;

  // Normalise skills — backend returns a plain object or Map
  const skillsObj = latest.skills instanceof Map
    ? Object.fromEntries(latest.skills)
    : (latest.skills || {});

  const entries = Object.entries(skillsObj).map(([id, v]) => ({ id, name: skillName(id), value: v }));
  const strong = entries.filter((e) => e.value >= 70).sort((a, b) => b.value - a.value);
  const weak   = entries.filter((e) => e.value < 70).sort((a, b) => a.value - b.value);

  const diff = latest.difficulty || {};

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal/15 text-teal"><Icon name="check" size={20} /></span>
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">Assessment completed</h1>
          <p className="text-[13.5px] text-muted">{latest.correct} correct · {latest.incorrect} incorrect · {latest.questions} questions
            {latest.timeTaken ? ` · ${Math.floor(latest.timeTaken / 60)}m ${latest.timeTaken % 60}s` : ''}
          </p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card className="flex flex-col items-center p-6 text-center">
          <Ring value={latest.overall} size={168} stroke={13} label="overall score" tone={latest.overall >= 70 ? 'teal' : latest.overall >= 50 ? 'amber' : 'rose'} />
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">Weighted by question difficulty — advanced questions contribute more than beginner ones.</p>
          <Button className="mt-5 w-full" onClick={() => navigate('/analysis')}>Analyse my skills with AI<Icon name="arrow" size={16} /></Button>
        </Card>

        <div className="space-y-5">
          <Card className="p-6">
            <div className="mb-5 text-[15px] font-bold">Topic-wise performance</div>
            <Bars data={entries.map((e) => ({ name: e.name, value: e.value }))} />
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2 text-[14px] font-bold"><Icon name="check" size={16} className="text-teal" />Strong areas</div>
              {strong.length ? strong.map((s) => (
                <div key={s.id} className="mb-2 flex justify-between text-[13.5px]"><span>{s.name}</span><span className="font-mono text-teal">{s.value}%</span></div>
              )) : <p className="text-[13px] text-muted">Nothing above 70% yet.</p>}
            </Card>
            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2 text-[14px] font-bold"><Icon name="alert" size={16} className="text-amber2" />Needs improvement</div>
              {weak.length ? weak.map((s) => (
                <div key={s.id} className="mb-2 flex justify-between text-[13.5px]"><span>{s.name}</span><span className="font-mono text-amber2">{s.value}%</span></div>
              )) : <p className="text-[13px] text-muted">Every assessed skill is above 70%.</p>}
            </Card>
          </div>

          <Card className="p-6">
            <div className="mb-4 text-[15px] font-bold">Difficulty analysis</div>
            <div className="space-y-4">
              {['basic', 'intermediate', 'advanced'].map((k) =>
                diff[k] === null || diff[k] === undefined ? (
                  <div key={k} className="flex justify-between text-[13px] text-muted">
                    <span>{k[0].toUpperCase() + k.slice(1)}</span><span>not reached in this attempt</span>
                  </div>
                ) : <Meter key={k} name={k[0].toUpperCase() + k.slice(1)} value={diff[k]} />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
