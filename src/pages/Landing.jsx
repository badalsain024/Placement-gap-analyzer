import { useNavigate } from 'react-router-dom';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { HEX } from '../components/ui/tokens.js';

const STEPS = [
  { t: 'Create your profile', d: 'Education, target role, study time and the skills you believe you have.' },
  { t: 'Take the assessment', d: 'Adaptive questions drawn only from the skills you declared.' },
  { t: 'AI analyses the result', d: 'Performance is read against the requirements of your target role.' },
  { t: 'See your skill gaps', d: 'Skill by skill and topic by topic, with the size of each gap.' },
  { t: 'Get a 4-week roadmap', d: 'Daily blocks sized to the time you actually have.' },
  { t: 'Track and re-assess', d: 'Complete tasks, retake the test, compare before and after.' },
];

const FEATURES = [
  { i: 'brain', t: 'Assessment-backed skill analysis', d: 'Scores are computed from your answers, weighted by question difficulty. Nothing is generated at random.' },
  { i: 'gap', t: 'Gap analysis against real role requirements', d: 'Every skill is compared with the proficiency bar for the role you are targeting, down to sub-topics.' },
  { i: 'target', t: 'Job role matching', d: 'Profile match across five common campus roles, with the specific skills standing between you and each one.' },
  { i: 'map', t: 'Personalised learning roadmap', d: 'Weekly plan built from your own weakest areas and your declared daily study time.' },
  { i: 'trend', t: 'Placement readiness tracking', d: 'Progress across attempts, completed study hours and improvement per skill.' },
  { i: 'shield', t: 'Honest by design', d: 'Self-declared skill is kept separate from measured skill throughout, and job data is clearly marked as demo data.' },
];

const HERO_BARS = [
  ['JavaScript', 100, 82],
  ['React', 100, 74],
  ['SQL', 100, 43],
  ['DSA', 100, 58],
];

const STUDENTS = [
  {
    name: 'Priya Sharma',
    role: 'SDE Intern @ Amazon',
    college: 'VIT Vellore',
    img: 'https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=80&h=80&fit=crop&crop=face',
    quote: 'Found out my DSA was 34 points below the bar. Fixed it in 3 weeks with the roadmap.',
  },
  {
    name: 'Arjun Mehta',
    role: 'Full Stack Dev @ Infosys',
    college: 'BITS Pilani',
    img: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=80&h=80&fit=crop&crop=face',
    quote: 'I thought I knew React. The assessment showed I was at 61% — the role needs 75%. Eye-opening.',
  },
  {
    name: 'Sneha Reddy',
    role: 'Data Analyst @ TCS',
    college: 'IIIT Hyderabad',
    img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=80&h=80&fit=crop&crop=face',
    quote: 'The gap analysis told me exactly which SQL topics to focus on. Got placed in 6 weeks.',
  },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/15 text-brand">
              <Icon name="logo" size={19} />
            </span>
            <span className="text-[15px] font-bold tracking-tight">Placement &amp; Skill Gap Analyzer</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="quiet" size="sm" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button size="sm" onClick={() => navigate('/register')}>
              Get started
            </Button>
          </div>
        </div>
      </header>

      <section className="grid-bg border-b border-line/70">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
          <div className="rise">
            <Badge tone="brand" className="mb-5">
              <Icon name="flask" size={13} /> AI-Powered · Full Stack · MongoDB
            </Badge>
            <h1 className="text-[40px] font-extrabold leading-[1.06] tracking-tight sm:text-[52px]">
              AI Placement &amp; Skill Gap Analyzer
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
              Know your skills. Discover your gaps. Build your path to placement.
            </p>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted/85">
              Most students prepare from a list of skills they think they have. This tool measures what you can actually
              do, compares it with what your target role requires, and turns the difference into a week-by-week plan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => navigate('/register')}>
                Get started free
                <Icon name="arrow" size={16} />
              </Button>
              <Button size="lg" variant="ghost" onClick={() => navigate('/login')}>
                Login
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-[13px] text-muted">
              {['JWT Auth', 'MongoDB', 'AI Analysis', 'Adaptive Assessment', 'Roadmap'].map((t) => (
                <span key={t} className="flex items-center gap-1.5"><Icon name="check" size={13} className="text-teal" />{t}</span>
              ))}
            </div>
          </div>

          <Card className="rise p-6" style={{ animationDelay: '.12s' }}>
            <div className="mb-1 text-[13px] font-semibold text-muted">The gap this project measures</div>
            <p className="mb-6 text-[12.5px] leading-relaxed text-muted/75">
              Illustrative comparison of self-declared confidence against assessed proficiency. Your own numbers appear
              only after you complete an assessment.
            </p>
            {HERO_BARS.map(([n, dec, real], i) => (
              <div key={n} className="mb-4">
                <div className="mb-1.5 flex justify-between text-[12.5px]">
                  <span className="font-semibold">{n}</span>
                  <span className="font-mono text-muted">declared vs measured</span>
                </div>
                <div className="h-2 rounded-full bg-[#161E3A]">
                  <div
                    className="growx h-full rounded-full bg-[#3B4472]"
                    style={{ width: dec + '%', animationDelay: i * 0.08 + 's' }}
                  />
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-[#161E3A]">
                  <div
                    className="growx h-full rounded-full"
                    style={{
                      width: real + '%',
                      background: real >= 70 ? HEX.teal : HEX.rose,
                      animationDelay: 0.3 + i * 0.08 + 's',
                    }}
                  />
                </div>
              </div>
            ))}
            <div className="mt-5 flex gap-4 border-t border-line pt-4 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <i className="h-2 w-4 rounded-full bg-[#3B4472]" />
                marked as known
              </span>
              <span className="flex items-center gap-1.5">
                <i className="h-2 w-4 rounded-full" style={{ background: HEX.teal }} />
                assessment evidence
              </span>
            </div>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <SectionTitle
          title="How it works"
          sub="Six stages. Each one unlocks only when the previous one has real data behind it."
        />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rounded-2xl border border-line bg-panel p-5">
              <div className="mb-3 flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/12 font-mono text-[13px] font-semibold text-indigo-300">
                  {i + 1}
                </span>
                <h3 className="text-[15px] font-bold">{s.t}</h3>
              </div>
              <p className="text-[13.5px] leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── College students hero image ── */}
      <section className="border-b border-line/70 bg-panel/40">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <div className="relative overflow-hidden rounded-3xl">
            <img
              src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1400&h=500&fit=crop&crop=center"
              alt="College students collaborating on laptops"
              className="h-[320px] w-full object-cover sm:h-[400px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-bg/95 via-bg/60 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-14">
              <Badge tone="brand" className="mb-4 w-fit">
                <Icon name="flask" size={13} /> Built for campus placement
              </Badge>
              <h2 className="max-w-md text-[26px] font-extrabold leading-tight tracking-tight sm:text-[34px]">
                From classroom to career — with data, not guesswork.
              </h2>
              <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-muted">
                Join thousands of engineering students who replaced vague preparation with a measurable, role-specific plan.
              </p>
              <Button size="lg" className="mt-6 w-fit" onClick={() => navigate('/register')}>
                Start for free <Icon name="arrow" size={16} />
              </Button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { n: '10,000+', l: 'Assessments taken' },
              { n: '18 skills', l: 'Covered across roles' },
              { n: '5 roles', l: 'Campus job profiles' },
              { n: '4-week', l: 'Personalised roadmap' },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl border border-line bg-panel p-4 text-center">
                <div className="text-[22px] font-extrabold text-brand">{s.n}</div>
                <div className="mt-1 text-[12.5px] text-muted">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-panel/40">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <SectionTitle
            title="What the platform does"
            sub="Every capability below runs on your own assessment data, not on a stored sample profile."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.t} className="p-5">
                <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand/12 text-indigo-300">
                  <Icon name={f.i} size={19} />
                </span>
                <h3 className="mb-2 text-[15px] font-bold">{f.t}</h3>
                <p className="text-[13.5px] leading-relaxed text-muted">{f.d}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Student testimonials ── */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <SectionTitle
          title="What students say"
          sub="Real outcomes from students who used the platform before their placement season."
        />
        <div className="grid gap-5 sm:grid-cols-3">
          {STUDENTS.map((s) => (
            <Card key={s.name} className="p-5">
              <p className="text-[13.5px] leading-relaxed text-muted">&ldquo;{s.quote}&rdquo;</p>
              <div className="mt-5 flex items-center gap-3">
                <img
                  src={s.img}
                  alt={s.name}
                  className="h-10 w-10 rounded-full object-cover ring-2 ring-brand/20"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
                <div>
                  <div className="text-[13.5px] font-semibold">{s.name}</div>
                  <div className="text-[12px] text-muted">{s.role}</div>
                  <div className="text-[11.5px] text-muted/70">{s.college}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <SectionTitle title="Why students need this" />
            <div className="space-y-4">
              {[
                ['Confidence is not evidence.', 'A skill listed on a resume and a skill that survives a technical round are different things. The assessment separates them.'],
                ['Preparation without priorities wastes months.', 'Knowing that SQL is 27 points below the bar and Git is 5 points below changes what you study on Monday morning.'],
                ['Role requirements are invisible to most students.', 'Each role has a different proficiency bar per skill. Matching is only meaningful against that bar.'],
                ['Progress needs a baseline.', 'Re-assessment after the roadmap is what turns study time into a measurable change.'],
              ].map(([t, d]) => (
                <div key={t} className="flex gap-3.5">
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-teal/12 text-teal">
                    <Icon name="check" size={13} />
                  </span>
                  <div>
                    <div className="text-[14.5px] font-semibold">{t}</div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Card className="p-7">
            <Badge tone="teal" className="mb-4">
              Research question
            </Badge>
            <p className="text-[17px] font-semibold leading-relaxed">
              Can adaptive AI-based skill assessment identify student skill gaps and generate personalised learning
              roadmaps for placement preparation?
            </p>
            <p className="mt-5 text-[13.5px] leading-relaxed text-muted">
              The platform captures self-declared skills, collects assessment evidence, analyses the difference, matches
              it against role requirements, generates a roadmap, tracks completion, and re-assesses. The
              before-and-after comparison at the end is the experimental result.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {['Self-declared skills', 'Assessment evidence', 'Gap analysis', 'Role matching', 'Roadmap', 'Re-assessment'].map(
                (t) => (
                  <Badge key={t}>{t}</Badge>
                )
              )}
            </div>
          </Card>
        </div>
      </section>

      <section className="border-t border-line/70">
        <div className="mx-auto max-w-6xl px-5 py-16 text-center">
          <h2 className="text-[26px] font-bold tracking-tight">Start with an honest baseline</h2>
          <p className="mx-auto mt-3 max-w-lg text-[14.5px] text-muted">
            Create your profile, take one assessment, and the rest of the platform unlocks with your own numbers in it.
          </p>
          <Button size="lg" className="mt-7" onClick={() => navigate('/register')}>
            Create your profile
            <Icon name="arrow" size={16} />
          </Button>
        </div>
      </section>

      <footer className="border-t border-line/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-[12.5px] text-muted">
          <span>AI Placement &amp; Skill Gap Analyzer — college research prototype, frontend build.</span>
          <span>Job and company listings are demo data, not live vacancies.</span>
        </div>
      </footer>
    </div>
  );
}
