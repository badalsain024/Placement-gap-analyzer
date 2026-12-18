import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { roleById } from '../data/roles.js';
import { buildRoadmap } from '../lib/engine.js';
import { roadmapApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import Ring from '../components/charts/Ring.jsx';
import LockedNotice from '../components/layout/LockedNotice.jsx';

const DIFF_TONE = { Beginner: 'teal', Intermediate: 'amber', Advanced: 'rose' };

export default function Roadmap() {
  const { data, update, latest } = useApp();
  const navigate  = useNavigate();
  const toast     = useToast();
  const [week,     setWeek]     = useState(1);
  const [building, setBuilding] = useState(false);
  // weekStatus: array of { week, unlocked, checkpointUnlocked, checkpointPassed }
  const [weekStatus, setWeekStatus] = useState([]);

  if (!latest) return <LockedNotice title="Personalised roadmap" />;

  const rm      = data.roadmap;
  const latestId = latest._id || latest.id;
  const stale   = rm && rm.attemptId && rm.attemptId !== latestId;

  // Sync week status from roadmap data
  useEffect(() => {
    if (!rm?.weeks) return;
    setWeekStatus(rm.weeks.map((w) => ({
      week:               w.week,
      unlocked:           w.unlocked ?? (w.week === 1),
      checkpointUnlocked: w.checkpointUnlocked ?? false,
      checkpointPassed:   w.checkpointPassed   ?? false,
    })));
  }, [rm]);

  const build = async () => {
    setBuilding(true);
    try {
      if (data.useBackend) {
        const { roadmap } = await roadmapApi.build();
        const doneTasks = roadmap.doneTasks
          ? Object.fromEntries(Object.entries(roadmap.doneTasks))
          : {};
        update((p) => ({ ...p, roadmap, doneTasks: stale ? {} : doneTasks }));
        toast('Roadmap generated!', 'success');
      } else {
        const roadmap = buildRoadmap(latest, data.profile, data.skills);
        update((p) => ({ ...p, roadmap, doneTasks: stale ? {} : p.doneTasks }));
        toast('Roadmap generated!', 'success');
      }
    } catch (e) { toast(e.message, 'error'); }
    finally { setBuilding(false); }
  };

  if (!rm || building) {
    return (
      <div>
        <SectionTitle
          title="Personalised roadmap"
          sub={`Built from your weakest skills against ${roleById(data.profile.role).name}, sized to ${data.profile.studyMinutes} minutes a day.`}
        />
        <Card className="p-10 text-center">
          {building ? (
            <>
              <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand/12 text-brand">
                <Icon name="map" size={26} className="spin" />
              </div>
              <p className="text-[15px] font-semibold">Allocating study blocks…</p>
              <p className="mt-1.5 text-[13px] text-muted">Weighting each skill by the size of its gap.</p>
            </>
          ) : (
            <>
              <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-brand/12 text-brand">
                <Icon name="map" size={26} />
              </div>
              <h2 className="text-[18px] font-bold">Generate your 4-week plan</h2>
              <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-muted">
                The plan uses your actual gaps, weights daily time towards the largest one, and adds a practice block every week.
              </p>
              <Button size="lg" className="mt-6" onClick={build}>
                Generate roadmap<Icon name="arrow" size={16} />
              </Button>
            </>
          )}
        </Card>
      </div>
    );
  }

  const tasks    = rm.weeks.find((w) => w.week === week)?.tasks || [];
  const allTasks = rm.weeks.flatMap((w) => w.tasks);
  const doneCount = allTasks.filter((t) => data.doneTasks[t.id]).length;
  const pct      = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;
  const hours    = Math.round(
    (allTasks.filter((t) => data.doneTasks[t.id]).reduce((s, t) => s + t.minutes, 0) * 7) / 60
  );

  const currentWeekStatus = weekStatus.find((ws) => ws.week === week) || {};
  const weekTasks         = rm.weeks.find((w) => w.week === week)?.tasks || [];
  const weekDone          = weekTasks.filter((t) => data.doneTasks[t.id]).length;
  const weekPct           = weekTasks.length ? Math.round((weekDone / weekTasks.length) * 100) : 0;

  const toggle = async (id) => {
    if (data.useBackend) {
      try {
        const res = await roadmapApi.toggle(id);
        update((p) => ({ ...p, doneTasks: res.doneTasks }));
        // Sync week status from response
        if (res.weeks) {
          setWeekStatus(res.weeks);
          // Also update roadmap weeks in data so unlock persists
          update((p) => ({
            ...p,
            roadmap: p.roadmap ? {
              ...p.roadmap,
              weeks: p.roadmap.weeks.map((w) => {
                const ws = res.weeks.find((rw) => rw.week === w.week);
                return ws ? { ...w, ...ws } : w;
              }),
            } : p.roadmap,
          }));
        }
      } catch (e) {
        toast(e.message, 'error');
      }
    } else {
      update((p) => ({ ...p, doneTasks: { ...p.doneTasks, [id]: !p.doneTasks[id] } }));
    }
  };

  return (
    <div>
      <SectionTitle
        title="Personalised roadmap"
        sub={`${rm.dailyMinutes} minutes a day across 4 weeks for ${roleById(rm.roleId).name}.`}
        right={
          <Button variant="ghost" size="sm" onClick={build}>
            <Icon name="refresh" size={15} />Rebuild from latest attempt
          </Button>
        }
      />
      {stale && (
        <p className="mb-5 rounded-xl border border-amber2/25 bg-amber2/[0.07] p-3.5 text-[12.5px] text-amber2/90">
          This plan was built from an earlier attempt. Rebuild it to use your latest scores.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div>
          {/* Week tabs */}
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            {rm.weeks.map((w) => {
              const ws      = weekStatus.find((s) => s.week === w.week) || {};
              const wd      = w.tasks.filter((t) => data.doneTasks[t.id]).length;
              const locked  = !ws.unlocked && w.week !== 1;
              return (
                <button
                  key={w.week}
                  onClick={() => !locked && setWeek(w.week)}
                  disabled={locked}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-left transition-colors ${
                    week === w.week
                      ? 'border-brand bg-brand/12'
                      : locked
                      ? 'cursor-not-allowed border-line bg-panel opacity-40'
                      : 'border-line bg-panel hover:border-brand/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[13px] font-bold">
                    {locked && <Icon name="lock" size={11} className="text-muted" />}
                    Week {w.week}
                    {ws.checkpointPassed && <Icon name="check" size={11} className="text-teal" />}
                  </div>
                  <div className="text-[11px] text-muted">
                    {locked ? 'Locked' : `${wd}/${w.tasks.length} done`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Tasks */}
          <div className="space-y-3">
            {tasks.map((t) => {
              const on = !!data.doneTasks[t.id];
              return (
                <Card key={t.id} className={`p-5 transition-colors ${on ? 'border-teal/30 bg-teal/[0.05]' : ''}`}>
                  <div className="flex gap-4">
                    <button
                      onClick={() => toggle(t.id)}
                      aria-label={on ? 'Mark incomplete' : 'Mark complete'}
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition-colors ${
                        on ? 'border-teal bg-teal text-[#062018]' : 'border-line bg-panel2 text-transparent hover:border-teal/60'
                      }`}
                    >
                      <Icon name="check" size={14} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-[15px] font-bold ${on ? 'text-muted line-through' : ''}`}>{t.title}</h3>
                        <Badge tone="brand">{t.skillName}</Badge>
                        <Badge tone={DIFF_TONE[t.difficulty]}>{t.difficulty}</Badge>
                        <Badge><Icon name="clock" size={11} />{t.minutes} min/day</Badge>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">{t.desc}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {t.topics.map((x) => (
                          <span key={x} className="rounded-lg border border-line bg-panel2 px-2.5 py-1 text-[11.5px] text-muted">{x}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Checkpoint section */}
          {data.useBackend && (
            <div className="mt-5">
              <CheckpointPanel
                week={week}
                weekPct={weekPct}
                status={currentWeekStatus}
                navigate={navigate}
              />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <Card className="p-5 text-center">
            <Ring value={pct} size={128} label="tasks done" tone={pct >= 66 ? 'teal' : 'brand'} />
            <div className="mt-3 text-[13px] text-muted">{doneCount} of {allTasks.length} blocks completed</div>
            <div className="mt-1 font-mono text-[12.5px] text-muted">≈ {hours} study hours logged</div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 text-[14px] font-bold">Daily time split — week {week}</div>
            <div className="space-y-3">
              {tasks.map((t) => (
                <div key={t.id}>
                  <div className="flex justify-between text-[12.5px]">
                    <span>{t.skillName}</span>
                    <span className="font-mono text-muted">{t.minutes} min</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-[#161E3A]">
                    <div className="h-full rounded-full bg-brand" style={{ width: (t.minutes / rm.dailyMinutes) * 100 + '%' }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Weekly checkpoint summary sidebar */}
          {data.useBackend && weekStatus.length > 0 && (
            <Card className="p-5">
              <div className="mb-3 text-[14px] font-bold">Checkpoint status</div>
              <div className="space-y-2">
                {weekStatus.map((ws) => (
                  <div key={ws.week} className="flex items-center justify-between text-[13px]">
                    <span className="text-muted">Week {ws.week}</span>
                    {!ws.unlocked && ws.week !== 1
                      ? <Badge tone="muted">Locked</Badge>
                      : ws.checkpointPassed
                      ? <Badge tone="teal">Passed ✓</Badge>
                      : ws.checkpointUnlocked
                      ? <Badge tone="amber">Ready</Badge>
                      : <Badge tone="muted">In progress</Badge>
                    }
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <div className="mb-2 text-[14px] font-bold">Final step</div>
            <p className="text-[13px] leading-relaxed text-muted">
              After completing all 4 weeks, retake the baseline assessment to measure your actual improvement.
            </p>
            <Button size="sm" className="mt-4" onClick={() => navigate('/assessment')}>
              <Icon name="refresh" size={14} />Take assessment again
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CheckpointPanel({ week, weekPct, status, navigate }) {
  const { unlocked, checkpointUnlocked, checkpointPassed } = status;
  const isWeek1 = week === 1;
  const effectivelyUnlocked = isWeek1 || unlocked;

  if (!effectivelyUnlocked) {
    return (
      <Card className="p-5 opacity-60">
        <div className="flex items-center gap-3">
          <Icon name="lock" size={18} className="text-muted" />
          <div>
            <div className="text-[14px] font-bold">Week {week} Checkpoint</div>
            <p className="text-[12.5px] text-muted">Complete Week {week - 1} checkpoint to unlock this week.</p>
          </div>
        </div>
      </Card>
    );
  }

  if (checkpointPassed) {
    return (
      <Card className="border-teal/30 bg-teal/[0.05] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal/20 text-teal">
              <Icon name="check" size={16} />
            </span>
            <div>
              <div className="text-[14px] font-bold text-teal">Week {week} Checkpoint Passed</div>
              <p className="text-[12.5px] text-muted">Week {week + 1} is unlocked. You can retake for practice.</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate(`/roadmap/week/${week}/checkpoint`)}>
            Retake
          </Button>
        </div>
      </Card>
    );
  }

  if (checkpointUnlocked) {
    return (
      <Card className="border-brand/30 bg-brand/[0.05] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[14px] font-bold">Week {week} Checkpoint Ready</div>
            <p className="text-[12.5px] text-muted">
              You've completed {weekPct}% of Week {week} tasks. Take the checkpoint to unlock Week {week + 1}.
            </p>
          </div>
          <Button size="sm" onClick={() => navigate(`/roadmap/week/${week}/checkpoint`)}>
            Start Checkpoint<Icon name="arrow" size={14} />
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 rounded-full bg-[#161E3A]">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: weekPct + '%' }} />
        </div>
        <span className="font-mono text-[12.5px] text-muted">{weekPct}%</span>
      </div>
      <p className="mt-2 text-[12.5px] text-muted">
        Complete 60% of Week {week} tasks to unlock the checkpoint assessment.
      </p>
    </Card>
  );
}
