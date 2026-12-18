import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { skillName } from '../data/skills.js';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import Ring from '../components/charts/Ring.jsx';
import Bars from '../components/charts/Bars.jsx';

export default function WeeklyResult() {
  const { week: weekParam } = useParams();
  const week     = parseInt(weekParam, 10);
  const navigate = useNavigate();
  const { state } = useLocation();

  if (!state?.attempt) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted">No result data found.</p>
        <Button className="mt-4" onClick={() => navigate('/roadmap')}>Back to Roadmap</Button>
      </div>
    );
  }

  const { attempt, passed, passingScore, topicBreakdown, weakTopics, reviewItems } = state;
  const diff = attempt.difficulty || {};

  const topicBars = Object.entries(topicBreakdown || {}).map(([topic, { correct, total }]) => ({
    name: topic,
    value: Math.round((correct / total) * 100),
  }));

  const diffRows = [
    { label: 'Easy',   value: diff.easy   ?? diff.basic },
    { label: 'Medium', value: diff.medium ?? diff.intermediate },
    { label: 'Hard',   value: diff.hard   ?? diff.advanced },
  ].filter((r) => r.value !== null && r.value !== undefined);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${passed ? 'bg-teal/15 text-teal' : 'bg-amber2/15 text-amber2'}`}>
          <Icon name={passed ? 'check' : 'alert'} size={20} />
        </span>
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">Week {week} Checkpoint {passed ? 'Passed' : 'Not Passed'}</h1>
          <p className="text-[13.5px] text-muted">
            {attempt.correct} correct · {attempt.incorrect} incorrect · {attempt.questions} questions
            {attempt.timeTaken ? ` · ${Math.floor(attempt.timeTaken / 60)}m ${attempt.timeTaken % 60}s` : ''}
          </p>
        </div>
      </div>

      {/* Pass/fail banner */}
      <div className={`mb-5 rounded-xl border p-4 ${passed ? 'border-teal/30 bg-teal/[0.07]' : 'border-amber2/30 bg-amber2/[0.07]'}`}>
        <p className={`text-[14px] font-semibold ${passed ? 'text-teal' : 'text-amber2'}`}>
          {passed
            ? `✓ You scored ${attempt.overall}% — Week ${week + 1} is now unlocked!`
            : `✗ You scored ${attempt.overall}% — need ${passingScore}% to pass. Review weak topics and retake.`}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <Card className="flex flex-col items-center p-6 text-center">
          <Ring
            value={attempt.overall}
            size={160}
            stroke={12}
            label="score"
            tone={passed ? 'teal' : attempt.overall >= 50 ? 'amber' : 'rose'}
          />
          <div className="mt-4 space-y-1 text-[13px] text-muted">
            <p>Passing score: {passingScore}%</p>
            <p>Your score: <span className="font-semibold text-white">{attempt.overall}%</span></p>
          </div>
          <div className="mt-5 w-full space-y-2">
            {passed ? (
              <Button className="w-full" onClick={() => navigate('/roadmap')}>
                Continue to Week {week + 1}<Icon name="arrow" size={15} />
              </Button>
            ) : (
              <Button className="w-full" onClick={() => navigate(`/roadmap/week/${week}/checkpoint`)}>
                Retake Checkpoint<Icon name="refresh" size={15} />
              </Button>
            )}
            <Button variant="ghost" className="w-full" onClick={() => navigate('/roadmap')}>
              Back to Roadmap
            </Button>
          </div>
        </Card>

        <div className="space-y-5">
          {/* Difficulty breakdown */}
          {diffRows.length > 0 && (
            <Card className="p-5">
              <div className="mb-4 text-[14px] font-bold">Difficulty breakdown</div>
              <div className="space-y-3">
                {diffRows.map(({ label, value }) => (
                  <div key={label}>
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span>{label}</span>
                      <span className="font-mono text-muted">{value}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#161E3A]">
                      <div
                        className={`h-full rounded-full transition-all ${value >= 70 ? 'bg-teal' : value >= 50 ? 'bg-amber2' : 'bg-rose2'}`}
                        style={{ width: value + '%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Topic breakdown */}
          {topicBars.length > 0 && (
            <Card className="p-5">
              <div className="mb-4 text-[14px] font-bold">Topic-wise performance</div>
              <Bars data={topicBars} height={160} />
            </Card>
          )}

          {/* Weak topics */}
          {weakTopics?.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 flex items-center gap-2 text-[14px] font-bold">
                <Icon name="alert" size={15} className="text-amber2" />Weak topics — revise before retaking
              </div>
              <div className="flex flex-wrap gap-2">
                {weakTopics.map((t) => (
                  <Badge key={t} tone="amber">{t}</Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Review incorrect answers */}
          {reviewItems?.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 text-[14px] font-bold">Review — incorrect answers</div>
              <div className="space-y-3">
                {reviewItems.map((item, i) => (
                  <div key={i} className="rounded-xl border border-line bg-panel2 p-3.5">
                    <div className="mb-1 flex gap-2">
                      <Badge tone="brand">{skillName(item.skill)}</Badge>
                      <Badge>{item.topic}</Badge>
                    </div>
                    <p className="text-[13px] leading-relaxed text-muted">{item.explanation || 'Review this topic in your roadmap.'}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
