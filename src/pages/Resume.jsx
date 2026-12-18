import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { resumeApi } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Icon from '../components/ui/Icon.jsx';
import SectionTitle from '../components/ui/SectionTitle.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';

const ROLES = [
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'Java Developer', 'Python Developer', 'Software Engineer', 'Data Analyst',
];
const EMPTY_CONTENT = {
  personal: { fullName: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
  summary: '', education: [], skills: [], projects: [], experience: [],
  certifications: [], achievements: [], languages: [],
};
const ROWS = {
  education: { title: 'Education', fields: [['degree', 'Degree'], ['institution', 'Institution'], ['year', 'Year'], ['details', 'Details']] },
  projects: { title: 'Projects', fields: [['name', 'Project name'], ['technologies', 'Technologies used'], ['description', 'What you built and your contribution'], ['link', 'Project link']] },
  experience: { title: 'Work experience / internship', fields: [['title', 'Role'], ['company', 'Organization'], ['duration', 'Dates'], ['description', 'Responsibilities and outcomes']] },
  certifications: { title: 'Certifications', fields: [['name', 'Certification'], ['issuer', 'Issuer'], ['year', 'Year']] },
};

function profileContent(data) {
  const profile = data.profile || {};
  const user = data.user || {};
  const education = user.degree || user.college || user.gradYear || profile.cgpa
    ? [{ degree: user.degree || '', institution: user.college || '', year: user.gradYear || '', details: profile.cgpa ? `CGPA: ${profile.cgpa}` : '' }]
    : [];
  return {
    ...EMPTY_CONTENT,
    personal: { ...EMPTY_CONTENT.personal, fullName: user.name || '', email: user.email || '', phone: user.phone || profile.phone || '' },
    education,
    skills: [...(profile.skills || data.skills || [])],
    projects: (profile.projects || []).map((item) => ({ name: item.name || '', technologies: item.tech || '', description: item.description || '', link: '' })),
    certifications: (profile.certs || []).map((item) => ({ name: item.name || '', issuer: item.issuer || '', year: item.year || '' })),
  };
}

function hydrateContent(content = {}) {
  return {
    ...EMPTY_CONTENT,
    ...content,
    personal: { ...EMPTY_CONTENT.personal, ...(content.personal || {}) },
    education: Array.isArray(content.education) ? content.education : [],
    skills: Array.isArray(content.skills) ? content.skills : [],
    projects: Array.isArray(content.projects) ? content.projects : [],
    experience: Array.isArray(content.experience) ? content.experience : [],
    certifications: Array.isArray(content.certifications) ? content.certifications : [],
    achievements: Array.isArray(content.achievements) ? content.achievements : [],
    languages: Array.isArray(content.languages) ? content.languages : [],
  };
}

function Textarea({ className = '', ...props }) {
  return <textarea {...props} className={`w-full rounded-xl border border-line bg-panel2 px-3.5 py-2.5 text-[13px] text-ink placeholder:text-muted/50 focus:border-brand outline-none ${className}`} />;
}

function EditableRows({ field, value, onChange }) {
  const spec = ROWS[field];
  const items = value[field] || [];
  const updateRow = (index, key, val) => onChange(field, items.map((item, i) => i === index ? { ...item, [key]: val } : item));
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-bold">{spec.title}</h3>
        <Button size="sm" variant="ghost" onClick={() => onChange(field, [...items, {}])}><Icon name="plus" size={14} />Add</Button>
      </div>
      {!items.length && <p className="mb-3 text-[12px] text-muted">Nothing added yet. Leave blank if this does not apply.</p>}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div className="rounded-xl border border-line bg-panel2 p-3" key={`${field}-${index}`}>
            <div className="mb-3 flex justify-end">
              <button onClick={() => onChange(field, items.filter((_, i) => i !== index))} className="text-[12px] text-rose2 hover:text-rose-300">Remove</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {spec.fields.map(([key, label]) => (
                <Field key={key} label={label}>
                  {key === 'description' || key === 'details'
                    ? <Textarea rows={3} value={item[key] || ''} onChange={(event) => updateRow(index, key, event.target.value)} />
                    : <Input value={item[key] || ''} onChange={(event) => updateRow(index, key, event.target.value)} />}
                </Field>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ResumePreview({ resume, content }) {
  const p = content.personal;
  const headings = [
    ['Professional Summary', content.summary ? [content.summary] : []],
    ['Technical Skills', content.skills],
    ['Education', content.education.map((x) => [x.degree, x.institution, x.year, x.details].filter(Boolean).join(' · '))],
    ['Projects', content.projects.map((x) => [x.name, x.technologies, x.description, x.link].filter(Boolean).join('\n'))],
    ['Experience', content.experience.map((x) => [x.title, x.company, x.duration, x.description].filter(Boolean).join('\n'))],
    ['Certifications', content.certifications.map((x) => [x.name, x.issuer, x.year].filter(Boolean).join(' · '))],
    ['Achievements', content.achievements],
    ['Languages', content.languages],
  ].filter(([, values]) => values.some(Boolean));
  const modern = resume.template === 'modern';
  return (
    <div className={`min-h-[700px] bg-white p-8 text-slate-800 shadow-xl sm:p-10 ${modern ? 'border-t-8 border-indigo-500' : 'border-t-4 border-slate-700'}`}>
      <header className={`border-b pb-4 ${modern ? 'border-indigo-100' : 'border-slate-200'}`}>
        <h2 className={`text-2xl font-bold ${modern ? 'text-indigo-700' : 'text-slate-900'}`}>{p.fullName || resume.title || 'Your Name'}</h2>
        <p className="mt-2 break-words text-[11px] text-slate-600">{[p.email, p.phone, p.location, p.github, p.linkedin, p.portfolio].filter(Boolean).join('  |  ') || 'Contact details appear here'}</p>
      </header>
      <div className="space-y-4 pt-3">
        {headings.map(([heading, values]) => (
          <section key={heading}>
            <h3 className={`mb-1.5 border-b pb-1 text-[11px] font-bold uppercase tracking-widest ${modern ? 'border-indigo-100 text-indigo-700' : 'border-slate-200 text-slate-700'}`}>{heading}</h3>
            <div className="space-y-1.5 text-[10px] leading-relaxed text-slate-700">
              {values.filter(Boolean).map((value, index) => <p className="whitespace-pre-line" key={index}>{value}</p>)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function ScoreRing({ score }) {
  return (
    <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#818cf8 ${score * 3.6}deg, #252b44 0deg)` }}>
      <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-panel text-center">
        <div><strong className="font-mono text-2xl">{score}</strong><span className="block text-[10px] text-muted">out of 100</span></div>
      </div>
    </div>
  );
}

export default function Resume() {
  const { data } = useApp();
  const toast = useToast();
  const fileRef = useRef(null);
  const [view, setView] = useState('dashboard');
  const [resumes, setResumes] = useState([]);
  const [history, setHistory] = useState([]);
  const [skillHistory, setSkillHistory] = useState([]);
  const [resume, setResume] = useState(null);
  const [content, setContent] = useState(profileContent(data));
  const [title, setTitle] = useState('My Resume');
  const [targetRole, setTargetRole] = useState(data.profile?.role === 'frontend' ? 'Frontend Developer' : 'Full Stack Developer');
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [selectedVerificationSkills, setSelectedVerificationSkills] = useState([]);
  const [skillSession, setSkillSession] = useState(null);
  const [activeSkillIndex, setActiveSkillIndex] = useState(0);
  const [verificationQuestion, setVerificationQuestion] = useState(null);
  const [verificationAnswer, setVerificationAnswer] = useState(null);
  const [questionProgress, setQuestionProgress] = useState({ answered: 0, total: 0 });
  const [verificationResults, setVerificationResults] = useState([]);
  const [showPracticeAnswers, setShowPracticeAnswers] = useState({});
  const [verificationBusy, setVerificationBusy] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [{ resumes: items }, { analyses }, { attempts }] = await Promise.all([
        resumeApi.list(), resumeApi.history(), resumeApi.skillVerificationHistory(),
      ]);
      setResumes(items);
      setHistory(analyses);
      setSkillHistory(attempts);
    } catch (error) {
      setLoadError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!data.useBackend) return;
    refresh().catch((error) => toast(error.message, 'error'));
  }, [data.useBackend, refresh, toast]);

  const startNew = () => {
    setResume(null);
    setContent(profileContent(data));
    setTitle('My Resume');
    setView('builder');
  };

  const openSkillReview = async (item) => {
    setVerificationBusy(true);
    try {
      const { resume: selected } = await resumeApi.get(item._id);
      setResume(selected);
      const reviewed = selected.skillsConfirmedVersion === selected.version;
      setSelectedVerificationSkills(reviewed ? [...selected.confirmedSkills] : []);
      setSkillSession(null);
      setVerificationResults([]);
      setView('verification');
      const { attempts } = await resumeApi.skillHistory(selected._id);
      setSkillHistory((current) => [
        ...current.filter((attempt) => String(attempt.resume) !== selected._id),
        ...attempts,
      ]);
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const confirmSkills = async () => {
    if (!resume?._id) return;
    setVerificationBusy(true);
    try {
      const confirmation = await resumeApi.confirmSkills(resume._id, selectedVerificationSkills);
      const updatedResume = {
        ...resume,
        confirmedSkills: confirmation.confirmedSkills,
        skillsConfirmedAt: confirmation.skillsConfirmedAt,
        skillsConfirmedVersion: confirmation.resumeVersion,
      };
      setResume(updatedResume);
      await refresh();
      toast('Skills confirmed. You can now start a separate assessment for each selected skill.', 'success');
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const startSkillSession = async () => {
    if (!resume?._id) return;
    setVerificationBusy(true);
    try {
      const session = await resumeApi.startSkillVerification(resume._id, selectedVerificationSkills);
      setSkillSession(session);
      setVerificationResults([]);
      setActiveSkillIndex(0);
      setVerificationQuestion(session.assessments[0]?.currentQuestion || null);
      setQuestionProgress({ answered: 0, total: session.assessments[0]?.total || 0 });
      setVerificationAnswer(null);
      setView('skill-session');
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const finishSkillAttempt = async (session, index) => {
    const active = session.assessments[index];
    setVerificationBusy(true);
    try {
      const { assessment } = await resumeApi.submitSkillAssessment(resume._id, active.assessmentId);
      const assessments = session.assessments.map((item, itemIndex) =>
        itemIndex === index ? assessment : item
      );
      const updatedSession = { ...session, assessments };
      setSkillSession(updatedSession);
      const nextIndex = assessments.findIndex((item, itemIndex) => itemIndex > index && item.status !== 'completed');
      if (nextIndex !== -1) {
        setActiveSkillIndex(nextIndex);
        setVerificationQuestion(assessments[nextIndex].currentQuestion);
        setQuestionProgress({
          answered: assessments[nextIndex].servedQuestionIndices?.length
            ? assessments[nextIndex].servedQuestionIndices.length - (assessments[nextIndex].status === 'in-progress' ? 1 : 0)
            : 0,
          total: assessments[nextIndex].total,
        });
        setVerificationAnswer(null);
      } else {
        setVerificationResults(assessments.filter((item) => item.status === 'completed'));
        setView('skill-report');
        const { attempts } = await resumeApi.skillHistory(resume._id);
        setSkillHistory((current) => [
          ...current.filter((attempt) => String(attempt.resume) !== resume._id),
          ...attempts,
        ]);
        await refresh();
        toast('Skill verification complete. Review your report and interview preparation below.', 'success');
      }
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const answerSkillQuestion = async () => {
    if (!skillSession || verificationAnswer === null || !verificationQuestion) return;
    const active = skillSession.assessments[activeSkillIndex];
    setVerificationBusy(true);
    try {
      const response = await resumeApi.answerSkillQuestion(
        resume._id, active.assessmentId, verificationQuestion._id, verificationAnswer
      );
      const assessments = skillSession.assessments.map((item, index) => index === activeSkillIndex
        ? {
          ...item,
          status: response.done ? 'awaiting-submit' : 'in-progress',
          currentQuestion: response.nextQuestion,
          currentQuestionIndex: response.questionIndex,
          servedQuestionIndices: response.done
            ? item.servedQuestionIndices
            : [...(item.servedQuestionIndices || []), response.questionIndex],
        }
        : item);
      const updatedSession = { ...skillSession, assessments };
      setSkillSession(updatedSession);
      setVerificationAnswer(null);
      setQuestionProgress({ answered: response.answered, total: response.total });
      if (response.done) {
        setVerificationQuestion(null);
        await finishSkillAttempt(updatedSession, activeSkillIndex);
      } else {
        setVerificationQuestion(response.nextQuestion);
      }
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const resumeSkillSession = async (attempt) => {
    setVerificationBusy(true);
    try {
      const { batchId, assessments } = await resumeApi.skillVerificationBatch(attempt.resume, attempt.batchId);
      const selectedResume = resumes.find((item) => item._id === String(attempt.resume));
      if (selectedResume) setResume(selectedResume);
      const session = { batchId, assessments };
      setSkillSession(session);
      setVerificationResults(assessments.filter((item) => item.status === 'completed'));
      const index = assessments.findIndex((item) => item.status !== 'completed');
      if (index < 0) {
        setVerificationResults(assessments);
        setView('skill-report');
      } else {
        setActiveSkillIndex(index);
        setVerificationQuestion(assessments[index].currentQuestion);
        setQuestionProgress({
          answered: assessments[index].servedQuestionIndices?.length
            ? assessments[index].servedQuestionIndices.length - (assessments[index].status === 'in-progress' ? 1 : 0)
            : 0,
          total: assessments[index].total,
        });
        setVerificationAnswer(null);
        setView('skill-session');
      }
    } catch (error) { toast(error.message, 'error'); }
    finally { setVerificationBusy(false); }
  };

  const toggleVerificationSkill = (skillId) => {
    setSelectedVerificationSkills((current) => current.includes(skillId)
      ? current.filter((id) => id !== skillId)
      : current.length < 5 ? [...current, skillId] : current);
  };

  const editResume = async (item) => {
    setBusy(true);
    try {
      const { resume: saved } = await resumeApi.get(item._id);
      setResume(saved);
      setTitle(saved.title);
      setContent(hydrateContent(saved.content));
      setView('builder');
    } catch (error) { toast(error.message, 'error'); }
    finally { setBusy(false); }
  };

  const saveResume = async () => {
    setBusy(true);
    try {
      const payload = { title, content, template: resume?.template || 'classic' };
      const { resume: saved } = resume?._id
        ? await resumeApi.update(resume._id, payload)
        : await resumeApi.create(payload);
      setResume(saved);
      setTitle(saved.title);
      setContent(hydrateContent(saved.content));
      await refresh();
      toast('Resume saved.', 'success');
    } catch (error) { toast(error.message, 'error'); }
    finally { setBusy(false); }
  };

  const uploadResume = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) {
      toast('Choose a PDF or DOCX file.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('File is too large. Maximum size is 5 MB.', 'error');
      return;
    }
    const form = new FormData();
    form.append('resume', file);
    setUploadProgress(0);
    try {
      const { resume: uploaded } = await resumeApi.upload(form, setUploadProgress);
      await refresh();
      setResume(uploaded);
      setTitle(uploaded.title);
      setContent(hydrateContent(uploaded.content));
      setView('builder');
      toast('Resume uploaded and text extracted. Add structured details before exporting or analyzing.', 'success');
    } catch (error) { toast(error.message, 'error'); }
    finally { setUploadProgress(null); }
  };

  const runAnalysis = async () => {
    if (!resume?._id) {
      toast('Save your resume before analysis.', 'error');
      return;
    }
    setBusy(true);
    try {
      const { analysis: result } = await resumeApi.analyze(resume._id, targetRole);
      setAnalysis(result);
      await refresh();
      setView('analyzer');
      toast('Resume analysis complete.', 'success');
    } catch (error) { toast(error.message, 'error'); }
    finally { setBusy(false); }
  };

  const setField = (field, value) => setContent((current) => ({ ...current, [field]: value }));
  const setPersonal = (field, value) => setContent((current) => ({ ...current, personal: { ...current.personal, [field]: value } }));
  const removeResume = async (item) => {
    if (!window.confirm(`Delete "${item.title}"? Existing analysis reports will be retained.`)) return;
    try {
      await resumeApi.remove(item._id);
      await refresh();
      toast('Resume deleted.', 'success');
    } catch (error) { toast(error.message, 'error'); }
  };
  const decide = async (suggestion, decision) => {
    try {
      const { analysis: updated } = await resumeApi.decideSuggestion(analysis._id, suggestion.id, decision);
      setAnalysis(updated);
      setHistory((items) => items.map((item) => item._id === updated._id ? updated : item));
    } catch (error) { toast(error.message, 'error'); }
  };
  const selectedHistory = useMemo(() => history.filter((item) => item.resume?._id === resume?._id), [history, resume]);
  const selectedSkillHistory = useMemo(
    () => skillHistory.filter((item) => String(item.resume) === resume?._id),
    [skillHistory, resume]
  );
  const verificationGroups = useMemo(() => [
    { status: 'demonstrated', title: 'Demonstrated Skills', tone: 'teal' },
    { status: 'needs-improvement', title: 'Needs Improvement', tone: 'amber' },
    { status: 'not-yet-demonstrated', title: 'Not Yet Demonstrated', tone: 'rose' },
  ].map((group) => ({
    ...group,
    items: verificationResults.filter((item) => item.result?.verificationStatus === group.status),
  })), [verificationResults]);
  const isSkillsConfirmed = Boolean(
    resume?.skillsConfirmedAt &&
    resume.skillsConfirmedVersion === resume.version &&
    selectedVerificationSkills.length === resume.confirmedSkills?.length &&
    selectedVerificationSkills.every((id) => resume.confirmedSkills.includes(id))
  );

  if (!data.useBackend) {
    return <Card className="p-8 text-center"><h2 className="text-lg font-bold">Resume tools need a saved account</h2><p className="mt-2 text-sm text-muted">Sign in with the backend connected to save resumes and analyses securely.</p></Card>;
  }

  return (
    <div>
      <SectionTitle title="Resume workspace" sub="Build and review an evidence-based resume for your target role." />
      <div className="mb-5 flex flex-wrap gap-2">
        {(() => {
          const currentView = ['skill-session', 'skill-report'].includes(view) ? 'verification' : view;
          return [
            ['dashboard', 'My resumes'], ['builder', 'Resume builder'], ['analyzer', 'AI analyzer'], ['verification', 'Verify skills'],
          ].map(([key, label]) => (
            <Button key={key} variant={currentView === key ? 'primary' : 'ghost'} size="sm" onClick={() => setView(key)}>{label}</Button>
          ));
        })()}
      </div>

      {view === 'dashboard' && (
        <div className="space-y-5">
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h3 className="font-bold">Add a resume</h3>
              <p className="mt-1 text-[12.5px] text-muted">Upload a PDF/DOCX or create a new ATS-friendly resume.</p>
              {uploadProgress !== null && <div className="mt-3 w-64"><div className="mb-1 flex justify-between text-[11px] text-muted"><span>Uploading</span><span>{uploadProgress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-panel2"><div className="h-full bg-brand transition-all" style={{ width: `${uploadProgress}%` }} /></div></div>}
            </div>
            <div className="flex gap-2">
              <input ref={fileRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={uploadResume} />
              <Button variant="ghost" onClick={() => fileRef.current?.click()} disabled={uploadProgress !== null}><Icon name="resume" size={15} />Upload file</Button>
              <Button onClick={startNew}><Icon name="plus" size={15} />Create new</Button>
            </div>
          </Card>
          {loading ? (
            <Card className="p-8 text-center"><div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-brand border-t-transparent" /><p className="text-[13px] text-muted">Loading saved resumes…</p></Card>
          ) : loadError ? (
            <Card className="p-6 text-center"><p className="text-[13px] text-rose2">{loadError}</p><Button className="mt-3" size="sm" onClick={() => refresh().catch((error) => toast(error.message, 'error'))}>Try again</Button></Card>
          ) : !resumes.length ? (
            <Card className="p-10 text-center">
              <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand/15 text-brand"><Icon name="resume" size={23} /></div>
              <h3 className="font-bold">Your resume list is empty</h3>
              <p className="mt-1 text-[13px] text-muted">Create a new resume or upload your existing PDF/DOCX file to get started.</p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {resumes.map((item) => (
                <Card key={item._id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-bold">{item.title}</h3>
                      <p className="mt-1 text-[11.5px] text-muted">Updated {new Date(item.updatedAt).toLocaleDateString()}</p>
                    </div>
                    <Badge tone={item.status === 'analyzed' ? 'teal' : item.status === 'uploaded' ? 'amber' : 'muted'}>{item.status}</Badge>
                  </div>
                  {item.latestAnalysis && <p className="mt-3 text-[12.5px] text-muted">Latest: {item.latestAnalysis.score}/100 · {item.latestAnalysis.targetRole}</p>}
                  {item.sourceFile?.name && <p className="mt-2 truncate text-[11px] text-muted">Original: {item.sourceFile.name}</p>}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                    <Button size="sm" variant="ghost" onClick={() => editResume(item)} disabled={busy}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setResume(item); setView('analyzer'); }} disabled={busy}>Analyze</Button>
                    <Button size="sm" variant="teal" onClick={() => openSkillReview(item)} disabled={verificationBusy}>Verify skills</Button>
                    <Button size="sm" variant="quiet" onClick={() => resumeApi.exportPdf(item._id).catch((error) => toast(error.message, 'error'))}>PDF</Button>
                    {item.sourceFile?.name && <Button size="sm" variant="quiet" onClick={() => resumeApi.download(item._id).catch((error) => toast(error.message, 'error'))}>Original</Button>}
                    <Button size="sm" variant="quiet" onClick={() => removeResume(item)}>Delete</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
          <Card className="p-5">
            <h3 className="font-bold">Analysis history</h3>
            {!history.length ? <p className="mt-2 text-[13px] text-muted">No saved reports yet. Analyze a resume to build your history.</p> : (
              <div className="mt-3 divide-y divide-line">
                {history.map((item, index) => {
                  const previous = history.slice(index + 1).find((older) => older.resume?._id === item.resume?._id && older.targetRole === item.targetRole);
                  return <div key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[12.5px]">
                    <div><span className="font-semibold">{item.resume?.title || item.resumeTitle || 'Resume'}</span><span className="mx-2 text-muted">·</span><span className="text-muted">{item.targetRole}</span></div>
                    <div className="text-muted">{item.score}/100{previous ? ` (${item.score - previous.score > 0 ? '+' : ''}${item.score - previous.score} vs previous)` : ''} · {new Date(item.createdAt).toLocaleDateString()}</div>
                  </div>;
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {view === 'builder' && (
        <div>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Field label="Resume name"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
            <Field label="Template"><Select value={resume?.template || 'classic'} onChange={(event) => setResume((item) => item ? { ...item, template: event.target.value } : { template: event.target.value })}><option value="classic">Classic</option><option value="modern">Modern</option></Select></Field>
            <Button onClick={saveResume} disabled={busy}>{busy ? 'Saving…' : 'Save resume'}</Button>
            {resume?._id && <Button variant="ghost" onClick={() => resumeApi.exportPdf(resume._id).catch((error) => toast(error.message, 'error'))}>Download PDF</Button>}
          </div>
          {resume?.rawText && (
            <Card className="mb-4 p-4">
              <details>
                <summary className="cursor-pointer text-[13px] font-semibold">Extracted source text · {resume.sourceFile?.name || 'uploaded document'}</summary>
                <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap text-[11px] leading-relaxed text-muted">{resume.rawText}</pre>
              </details>
            </Card>
          )}
          {resume?._id && (
            <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="text-[13px] font-semibold">Resume skills detected: {resume.extractedSkills?.length || 0}</div>
                <p className="mt-1 text-[11px] text-muted">Extracted items are unverified until you review and confirm them. Changes require a fresh review.</p>
              </div>
              <Button size="sm" variant="teal" onClick={() => {
                setSelectedVerificationSkills(
                  resume.skillsConfirmedVersion === resume.version ? [...(resume.confirmedSkills || [])] : []
                );
                setView('verification');
              }}>Review & confirm skills</Button>
            </Card>
          )}
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_0.9fr]">
            <div className="space-y-4">
              <Card className="p-5">
                <h3 className="mb-4 font-bold">Personal information and links</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['fullName', 'Full name'], ['email', 'Email'], ['phone', 'Phone'], ['location', 'Location'],
                    ['github', 'GitHub URL'], ['linkedin', 'LinkedIn URL'], ['portfolio', 'Portfolio URL'],
                  ].map(([field, label]) => <Field key={field} label={label}><Input value={content.personal[field] || ''} onChange={(event) => setPersonal(field, event.target.value)} /></Field>)}
                </div>
              </Card>
              <Card className="p-5">
                <h3 className="mb-3 font-bold">Professional summary</h3>
                <Textarea rows={5} value={content.summary} onChange={(event) => setField('summary', event.target.value)} placeholder="Write a concise summary using only your real background and goals." />
              </Card>
              <Card className="p-5">
                <h3 className="mb-3 font-bold">Technical skills</h3>
                <Textarea rows={3} value={content.skills.join(', ')} onChange={(event) => setField('skills', event.target.value.split(',').map((skill) => skill.trim()).filter(Boolean))} placeholder="Comma-separated skills you can genuinely discuss" />
                <p className="mt-2 text-[11px] text-muted">Only list skills you know. Your profile skills are prefilled and editable.</p>
              </Card>
              <EditableRows field="education" value={content} onChange={setField} />
              <EditableRows field="projects" value={content} onChange={setField} />
              <EditableRows field="experience" value={content} onChange={setField} />
              <EditableRows field="certifications" value={content} onChange={setField} />
              {[
                ['achievements', 'Achievements'], ['languages', 'Languages'],
              ].map(([field, label]) => <Card className="p-5" key={field}>
                <h3 className="mb-3 font-bold">{label}</h3>
                <Textarea rows={2} value={content[field].join(', ')} onChange={(event) => setField(field, event.target.value.split(',').map((item) => item.trim()).filter(Boolean))} placeholder="Comma-separated; do not add unsupported claims" />
              </Card>)}
            </div>
            <div className="space-y-4 xl:sticky xl:top-20">
              <div className="flex items-center justify-between"><h3 className="font-bold">Live preview</h3><span className="text-[11px] text-muted">PDF export preserves this content</span></div>
              <ResumePreview resume={resume || { title, template: 'classic' }} content={content} />
            </div>
          </div>
        </div>
      )}

      {view === 'analyzer' && (
        <div className="space-y-5">
          <Card className="flex flex-wrap items-end gap-3 p-5">
            <Field label="Resume to analyze">
              <Select value={resume?._id || ''} onChange={(event) => {
                const found = resumes.find((item) => item._id === event.target.value);
                setResume(found || null);
                setAnalysis(null);
              }}>
                <option value="">Select a saved resume</option>
                {resumes.map((item) => <option value={item._id} key={item._id}>{item.title}</option>)}
              </Select>
            </Field>
            <Field label="Target job role">
              <Select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}>{ROLES.map((roleName) => <option key={roleName}>{roleName}</option>)}</Select>
            </Field>
            <Button onClick={runAnalysis} disabled={busy || !resume?._id}>{busy ? 'Analyzing…' : 'Analyze resume'}</Button>
            {!resume?._id && <span className="text-[12px] text-amber2">Create or upload a resume first.</span>}
          </Card>
          {analysis && (
            <>
              <Card className="flex flex-wrap items-center gap-5 p-5">
                <ScoreRing score={analysis.score} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{analysis.targetRole} resume review</h3><Badge tone={analysis.aiGenerated ? 'teal' : 'amber'}>{analysis.aiGenerated ? 'AI suggestions' : 'Rule-based fallback'}</Badge></div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{analysis.scoreMethod}</p>
                  <p className="mt-2 text-[11px] text-muted">This is a resume completeness/readability guide, not a company ATS score. The score is based on the section checks below.</p>
                </div>
              </Card>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card className="p-5">
                  <h3 className="mb-4 font-bold">Section-wise analysis</h3>
                  <div className="space-y-4">
                    {analysis.sections.map((section) => <div key={section.key}>
                      <div className="mb-1 flex justify-between gap-3 text-[12px]"><span>{section.name} <span className="text-muted">({section.weight} pts)</span></span><strong>{section.score}/{section.weight}</strong></div>
                      <div className="h-1.5 rounded-full bg-panel2"><div className="h-full rounded-full bg-brand" style={{ width: `${section.weight ? (section.score / section.weight) * 100 : 0}%` }} /></div>
                      <p className="mt-1 text-[11px] text-muted">{section.feedback}</p>
                    </div>)}
                  </div>
                </Card>
                <Card className="space-y-4 p-5">
                  <div><h3 className="font-bold">Strengths</h3>{analysis.strengths.length ? <ul className="mt-2 list-inside list-disc space-y-1 text-[12px] text-teal">{analysis.strengths.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-[12px] text-muted">Add relevant details to highlight strengths.</p>}</div>
                  <div><h3 className="font-bold">Weaknesses and missing keywords</h3>{analysis.weaknesses.length ? <ul className="mt-2 list-inside list-disc space-y-1 text-[12px] text-muted">{analysis.weaknesses.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-[12px] text-muted">No section gaps detected by these checks.</p>}
                    {!!analysis.missingKeywords.length && <div className="mt-3 flex flex-wrap gap-1.5">{analysis.missingKeywords.map((item) => <Badge key={item} tone="amber">{item}</Badge>)}</div>}
                    <p className="mt-2 text-[11px] text-muted">A missing keyword is not a recommendation to claim that skill. Add it only if you have genuine, explainable experience; otherwise treat it as a learning topic.</p>
                  </div>
                </Card>
              </div>
              <Card className="p-5">
                <h3 className="font-bold">Resume claims vs assessed skills</h3>
                <p className="mt-1 text-[11.5px] text-muted">Resume skills are self-declared. Assessment scores are separate evidence and are never changed by this analysis.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {[
                    ['Mentioned, not assessed', analysis.skillComparison.declaredButNotAssessed || [], 'amber'],
                    ['Assessed, not mentioned', analysis.skillComparison.assessedButNotMentioned || [], 'teal'],
                    ['Not mentioned or assessed', analysis.skillComparison.notMentionedOrAssessed || [], 'muted'],
                  ].map(([heading, list, tone]) => <div key={heading} className="rounded-xl border border-line bg-panel2 p-3">
                    <h4 className="text-[12px] font-semibold">{heading}</h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">{list.length ? list.map((item) => <Badge key={item.id} tone={tone}>{item.name}{item.score !== undefined ? ` · ${item.score}%` : ''}</Badge>) : <span className="text-[11px] text-muted">None</span>}</div>
                  </div>)}
                </div>
                {analysis.skillComparison.assessedSkills?.length > 0 && <p className="mt-3 text-[11px] text-muted">Latest assessment data: {analysis.skillComparison.assessedSkills.map((item) => `${item.name} ${item.score}%`).join(' · ')}</p>}
                {analysis.skillComparison.profileDeclaredSkills?.length > 0 && <p className="mt-2 text-[11px] text-muted">Profile self-declared (separate from resume claims): {analysis.skillComparison.profileDeclaredSkills.map((item) => item.name).join(' · ')}</p>}
              </Card>
              <Card className="p-5">
                <h3 className="font-bold">Improvement suggestions</h3>
                <p className="mt-1 text-[11.5px] text-muted">Review each suggestion. Rewrites are not applied automatically and must be fact-checked before use.</p>
                {!analysis.suggestions.length && <p className="mt-3 text-[13px] text-muted">No suggestions were generated from the available resume information.</p>}
                <div className="mt-3 space-y-3">
                  {analysis.suggestions.map((suggestion) => (
                    <div key={suggestion.id} className="rounded-xl border border-line bg-panel2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div><div className="text-[12.5px] font-semibold">{suggestion.issue}</div><p className="mt-1 text-[12px] text-muted">{suggestion.suggestion}</p>{suggestion.proposedText && <p className="mt-2 border-l-2 border-brand pl-3 text-[12px] italic text-indigo-200">{suggestion.proposedText}</p>}</div>
                        {suggestion.decision === 'pending' ? <div className="flex gap-2"><Button size="sm" variant="teal" onClick={() => decide(suggestion, 'accepted')}>Accept</Button><Button size="sm" variant="quiet" onClick={() => decide(suggestion, 'rejected')}>Reject</Button></div> : <Badge tone={suggestion.decision === 'accepted' ? 'teal' : 'rose'}>{suggestion.decision}</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
              {!!selectedHistory.length && (
                <Card className="p-5">
                  <h3 className="font-bold">Previous reports for this resume</h3>
                  <div className="mt-3 divide-y divide-line">{selectedHistory.map((item) => <div key={item._id} className="flex justify-between gap-2 py-2 text-[12px]"><span>{item.targetRole} · {new Date(item.createdAt).toLocaleString()}</span><strong>{item.score}/100</strong></div>)}</div>
                </Card>
              )}
            </>
          )}
          {!analysis && <Card className="p-8 text-center"><h3 className="font-bold">Analyze a saved resume</h3><p className="mt-1 text-[13px] text-muted">Choose a resume and target role to get a transparent score, section feedback, keyword review, and skill comparison.</p></Card>}
        </div>
      )}

      {view === 'verification' && (
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="text-lg font-bold">Resume Skill Verification</h3>
            <p className="mt-2 text-[14px] font-semibold text-indigo-200">Your resume mentions these skills. Let's verify your actual knowledge before your next interview.</p>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">Review every extracted item. Extraction only finds terms in your resume; it does not prove that you know the skill. Choose up to five skills for separate short assessments.</p>
            <div className="mt-4 max-w-md">
              <Field label="Resume">
                <Select value={resume?._id || ''} onChange={(event) => {
                  const item = resumes.find((candidate) => candidate._id === event.target.value);
                  if (item) openSkillReview(item);
                  else setResume(null);
                }}>
                  <option value="">Select a saved resume</option>
                  {resumes.map((item) => <option value={item._id} key={item._id}>{item.title}</option>)}
                </Select>
              </Field>
            </div>
          </Card>
          {!resume?._id ? (
            <Card className="p-8 text-center"><h3 className="font-bold">Choose a saved resume first</h3><p className="mt-1 text-[13px] text-muted">Create a resume or upload a file to extract skills for your review.</p></Card>
          ) : (
            <>
              <Card className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div><h3 className="font-bold">{resume.title} · Detected skills</h3><p className="mt-1 text-[11px] text-muted">{resume.extractedSkills?.length || 0} terms found in the current resume version.</p></div>
                  {isSkillsConfirmed ? <Badge tone="teal">Selection confirmed</Badge> : <Badge tone="amber">Review required</Badge>}
                </div>
                {!resume.extractedSkills?.length ? (
                  <p className="text-[13px] text-muted">No supported technical skills were found. Add skills to the resume builder, save a new version, and review them here.</p>
                ) : (
                  <div className="space-y-4">
                    {[...new Set(resume.extractedSkills.map((skill) => skill.category))].map((category) => (
                      <div key={category}>
                        <h4 className="mb-2 text-[12px] font-semibold text-muted">{category}</h4>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {resume.extractedSkills.filter((skill) => skill.category === category).map((skill) => {
                            const checked = selectedVerificationSkills.includes(skill.id);
                            return (
                              <label key={skill.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${checked ? 'border-brand bg-brand/10' : 'border-line bg-panel2 hover:border-brand/40'}`}>
                                <input
                                  type="checkbox"
                                  className="mt-1 accent-indigo-500"
                                  checked={checked}
                                  disabled={!checked && selectedVerificationSkills.length >= 5}
                                  onChange={() => toggleVerificationSkill(skill.id)}
                                />
                                <span><span className="block text-[13px] font-semibold">{skill.label}</span><span className="text-[10.5px] text-muted">Found as: {skill.matchedTerms.join(', ')}</span></span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <Button
                    onClick={confirmSkills}
                    disabled={verificationBusy || !resume.extractedSkills?.length || (
                      !selectedVerificationSkills.length &&
                      !(resume.skillsConfirmedVersion === resume.version && resume.confirmedSkills?.length)
                    )}
                  >
                    {verificationBusy ? 'Saving…' : 'Confirm selected skills'}
                  </Button>
                  <Button variant="teal" onClick={startSkillSession} disabled={verificationBusy || !isSkillsConfirmed || !selectedVerificationSkills.length}>
                    {verificationBusy ? 'Preparing questions…' : 'Start skill assessments'}
                  </Button>
                  {!isSkillsConfirmed && <span className="text-[11px] text-amber2">Confirm your current selection before starting.</span>}
                </div>
                <p className="mt-3 text-[10.5px] text-muted">Changing resume content creates a new version and clears confirmation. Existing attempts remain saved against the version they assessed.</p>
              </Card>
              {!!selectedSkillHistory.length && (
                <Card className="p-5">
                  <h3 className="font-bold">Assessment history · {resume.title}</h3>
                  <div className="mt-3 divide-y divide-line">
                    {selectedSkillHistory.map((attempt, index) => {
                      const prior = selectedSkillHistory.slice(index + 1).find((older) =>
                        older.skill?.id === attempt.skill?.id && older.status === 'completed'
                      );
                      const delta = prior && attempt.result ? attempt.result.accuracy - prior.result?.accuracy : null;
                      return (
                        <div key={attempt._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div>
                            <div className="text-[12.5px] font-semibold">{attempt.skill?.label} <span className="font-normal text-muted">· resume v{attempt.resumeVersion}</span></div>
                            <div className="mt-1 text-[10.5px] text-muted">{new Date(attempt.completedAt || attempt.createdAt).toLocaleString()}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            {attempt.status === 'completed'
                              ? <><Badge tone={attempt.result?.verificationStatus === 'demonstrated' ? 'teal' : attempt.result?.verificationStatus === 'needs-improvement' ? 'amber' : 'rose'}>{attempt.result?.accuracy}% · {attempt.result?.proficiency}</Badge>{delta !== null && <span className={delta >= 0 ? 'text-[11px] text-teal' : 'text-[11px] text-rose2'}>{delta > 0 ? '+' : ''}{delta} vs prior</span>}<Button size="sm" variant="quiet" onClick={() => { setVerificationResults([attempt]); setView('skill-report'); }}>Report</Button></>
                              : <><Badge tone="amber">{attempt.status}</Badge><Button size="sm" variant="ghost" onClick={() => resumeSkillSession(attempt)} disabled={verificationBusy}>Resume</Button></>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[10.5px] text-muted">Retakes are separate records and remain tied to their saved resume version.</p>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {view === 'skill-session' && skillSession && (
        <div className="mx-auto max-w-3xl space-y-4">
          {(() => {
            const active = skillSession.assessments[activeSkillIndex];
            const questionNumber = questionProgress.answered + (active?.status === 'in-progress' ? 1 : 0);
            return (
              <>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div><div className="text-[12px] text-muted">Separate skill assessment {activeSkillIndex + 1} of {skillSession.assessments.length}</div><h2 className="mt-1 text-lg font-bold">{active?.skill.label}</h2></div>
                  <div className="flex flex-wrap gap-2"><Badge tone="brand">{active?.skill.category}</Badge><Badge tone={active?.questionSource === 'AI-generated questions' ? 'teal' : 'amber'}>{active?.questionSource || 'Question-bank fallback'}</Badge></div>
                  <div className="w-full"><div className="mb-1 flex justify-between text-[10.5px] text-muted"><span>Question progress</span><span>{questionProgress.answered}/{questionProgress.total}</span></div><div className="h-1.5 rounded-full bg-panel2"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${questionProgress.total ? (questionProgress.answered / questionProgress.total) * 100 : 0}%` }} /></div></div>
                </Card>
                {active?.status === 'awaiting-submit' ? (
                  <Card className="p-7 text-center">
                    <h3 className="font-bold">All questions answered</h3>
                    <p className="mt-2 text-[12.5px] text-muted">Submit this skill assessment to see the answer review and topic results.</p>
                    <Button className="mt-4" onClick={() => finishSkillAttempt(skillSession, activeSkillIndex)} disabled={verificationBusy}>{verificationBusy ? 'Scoring…' : 'Submit skill assessment'}</Button>
                  </Card>
                ) : verificationQuestion ? (
                  <Card className="p-6 sm:p-7">
                    <div className="mb-4 flex flex-wrap gap-2">
                      <Badge tone="brand">{verificationQuestion.topic}</Badge>
                      <Badge tone={verificationQuestion.difficulty === 'Easy' ? 'teal' : verificationQuestion.difficulty === 'Hard' ? 'rose' : 'amber'}>{verificationQuestion.difficulty}</Badge>
                      <Badge>{verificationQuestion.type === 'code' ? 'Code output' : verificationQuestion.type === 'scenario' ? 'Scenario' : verificationQuestion.type === 'conceptual' ? 'Conceptual' : 'Multiple choice'}</Badge>
                    </div>
                    <div className="mb-4 text-[11px] text-muted">Question {questionNumber} · difficulty adapts to your submitted answer</div>
                    {verificationQuestion.code && <pre className="mb-4 overflow-x-auto rounded-xl border border-line bg-[#0A0F22] p-4 font-mono text-[12px] leading-relaxed text-indigo-100">{verificationQuestion.code}</pre>}
                    <h3 className="text-[16px] font-bold leading-relaxed">{verificationQuestion.question}</h3>
                    <div className="mt-5 space-y-2.5">
                      {verificationQuestion.options.map((option, index) => (
                        <button key={index} onClick={() => setVerificationAnswer(index)} className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left ${verificationAnswer === index ? 'border-brand bg-brand/10' : 'border-line bg-panel2 hover:border-brand/40'}`}>
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/5 font-mono text-[11px]">{'ABCD'[index]}</span>
                          <span className="text-[13px] leading-relaxed">{option}</span>
                        </button>
                      ))}
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                      <p className="text-[10.5px] text-muted">Correct answers and explanations appear after submission.</p>
                      <Button onClick={answerSkillQuestion} disabled={verificationAnswer === null || verificationBusy}>{verificationBusy ? 'Saving answer…' : 'Submit answer'}</Button>
                    </div>
                  </Card>
                ) : <Card className="p-8 text-center"><div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-brand border-t-transparent" /><p className="text-[13px] text-muted">Restoring the active question…</p></Card>}
              </>
            );
          })()}
        </div>
      )}

      {view === 'skill-report' && (
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-lg font-bold">Resume Skill Verification Report</h2>
            <p className="mt-1 text-[12px] text-muted">Results are separate from your placement assessment and do not alter its scores.</p>
            <p className="mt-2 text-[10.5px] text-muted">A short quiz samples a limited set of topics. It is not a certification or a definitive judgment of real-world ability, and passing does not guarantee interview success.</p>
            <Button className="mt-4" size="sm" variant="ghost" onClick={() => setView('verification')}>Back to skill review</Button>
          </Card>
          {!!verificationResults.length && (
            <div className="grid gap-4 lg:grid-cols-3">
              {verificationGroups.map((group) => (
                <Card key={group.status} className="p-4">
                  <h3 className="text-[13px] font-bold">{group.title}</h3>
                  {group.items.length
                    ? <div className="mt-3 flex flex-wrap gap-1.5">{group.items.map((item) => <Badge key={item._id || item.assessmentId} tone={group.tone}>{item.skill?.label} · {item.result.accuracy}%</Badge>)}</div>
                    : <p className="mt-2 text-[11px] text-muted">No selected skill falls in this category.</p>}
                </Card>
              ))}
            </div>
          )}
          {verificationResults.map((assessment) => {
            const result = assessment.result;
            if (!result) return null;
            const tone = result.verificationStatus === 'demonstrated' ? 'teal' : result.verificationStatus === 'needs-improvement' ? 'amber' : 'rose';
            return (
              <div key={assessment._id || assessment.assessmentId} className="space-y-4">
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h3 className="text-lg font-bold">{assessment.skill?.label}</h3><p className="text-[11px] text-muted">Resume version {assessment.resumeVersion} · {new Date(assessment.completedAt || assessment.createdAt).toLocaleString()}</p><div className="mt-1"><Badge tone={assessment.questionSource === 'AI-generated questions' ? 'teal' : 'amber'}>{assessment.questionSource || 'Question-bank fallback'}</Badge></div></div>
                    <Badge tone={tone}>{result.accuracy}% · {result.proficiency}</Badge>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-line bg-panel2 p-3"><div className="text-[10.5px] text-muted">Total questions</div><div className="mt-1 font-mono text-lg">{result.total}</div></div>
                    <div className="rounded-xl border border-line bg-panel2 p-3"><div className="text-[10.5px] text-muted">Correct</div><div className="mt-1 font-mono text-lg text-teal">{result.correct}</div></div>
                    <div className="rounded-xl border border-line bg-panel2 p-3"><div className="text-[10.5px] text-muted">Incorrect</div><div className="mt-1 font-mono text-lg text-rose2">{result.incorrect}</div></div>
                  </div>
                  <p className="mt-3 text-[11px] text-muted">Proficiency bands: 0–39 Beginner · 40–59 Basic · 60–79 Intermediate · 80–100 Strong. These are internal indicators only.</p>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 font-bold">Difficulty performance</h3>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {['Easy', 'Medium', 'Hard'].map((level) => {
                      const row = result.difficultyPerformance[level];
                      return <div key={level} className="rounded-xl border border-line bg-panel2 p-3"><div className="text-[11px] text-muted">{level}</div><div className="mt-1 font-mono text-lg">{row.accuracy === null ? '—' : `${row.accuracy}%`}</div><div className="text-[10px] text-muted">{row.correct}/{row.total} correct</div></div>;
                    })}
                  </div>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 font-bold">Topic-wise performance</h3>
                  <div className="space-y-3">{result.topicPerformance.map((topic) => <div key={topic.topic}>
                    <div className="mb-1 flex justify-between gap-2 text-[12px]"><span>{topic.topic}</span><span>{topic.correct}/{topic.total} · {topic.accuracy}%</span></div>
                    <div className="h-1.5 rounded-full bg-panel2"><div className={`h-full rounded-full ${topic.accuracy >= 60 ? 'bg-teal' : 'bg-amber2'}`} style={{ width: `${topic.accuracy}%` }} /></div>
                  </div>)}</div>
                </Card>
                <Card className="p-5">
                  <h3 className="mb-3 font-bold">Answer review and explanations</h3>
                  <div className="space-y-3">
                    {result.reviewAnswers.map((answer, index) => (
                      <div key={`${answer.questionId}-${index}`} className="rounded-xl border border-line bg-panel2 p-4">
                        <div className="mb-2 flex flex-wrap gap-1.5"><Badge tone={answer.ok ? 'teal' : 'rose'}>{answer.ok ? 'Correct' : 'Review'}</Badge><Badge>{answer.topic}</Badge><Badge>{answer.difficulty}</Badge></div>
                        <p className="text-[12.5px] font-semibold">{answer.question}</p>
                        {answer.code && <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0A0F22] p-3 font-mono text-[11px]">{answer.code}</pre>}
                        <p className="mt-2 text-[11px] text-muted">Your answer: {answer.options[answer.given] || 'No answer'}{!answer.ok && <> · Correct answer: {answer.options[answer.correctAnswer]}</>}</p>
                        {answer.explanation && <p className="mt-1 text-[11px] text-indigo-200">{answer.explanation}</p>}
                      </div>
                    ))}
                  </div>
                </Card>
                <Card className="p-5">
                  <h3 className="font-bold">Interview preparation</h3>
                  <p className="mt-1 text-[11px] text-muted">Questions below target topics measured in this assessment; use your own project examples and revise before interviews.</p>
                  {result.interviewPrep.weakTopics.length > 0 && <p className="mt-3 text-[12px] text-amber2">Topics to revise: {result.interviewPrep.weakTopics.join(', ')}</p>}
                  <div className="mt-3 space-y-3">
                    {result.interviewPrep.interviewQuestions.map((item, index) => <div key={`${item.topic}-${index}`} className="rounded-xl border border-line bg-panel2 p-3">
                      <Badge tone="brand">{item.topic}</Badge><p className="mt-2 text-[12.5px] font-semibold">{item.question}</p><p className="mt-1 text-[11px] text-muted">{item.followUp}</p>
                    </div>)}
                  </div>
                  {!!result.interviewPrep.additionalPractice.length && (
                    <div className="mt-4 border-t border-line pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-[13px] font-bold">Additional practice questions</h4><Button size="sm" variant="quiet" onClick={() => setShowPracticeAnswers((current) => ({ ...current, [assessment.assessmentId || assessment._id]: !current[assessment.assessmentId || assessment._id] }))}>{showPracticeAnswers[assessment.assessmentId || assessment._id] ? 'Hide answers' : 'Show answers'}</Button></div>
                      <p className="mt-1 text-[10.5px] text-muted">{result.interviewPrep.practiceSource}</p>
                      {result.interviewPrep.additionalPractice.map((question, index) => <div key={`${question.questionId}-${index}`} className="mt-3 rounded-xl border border-line bg-panel2 p-3">
                        <div className="mb-1 flex gap-1.5"><Badge>{question.topic}</Badge><Badge>{question.difficulty}</Badge></div>
                        <p className="text-[12px] font-semibold">{question.question}</p>
                        {question.code && <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0A0F22] p-3 font-mono text-[11px]">{question.code}</pre>}
                        <ol className="mt-2 list-inside list-[upper-alpha] text-[11px] text-muted">{question.options.map((option, optionIndex) => <li key={optionIndex} className={showPracticeAnswers[assessment.assessmentId || assessment._id] && optionIndex === question.correctAnswer ? 'font-bold text-teal' : ''}>{option}</li>)}</ol>
                        {showPracticeAnswers[assessment.assessmentId || assessment._id] && <p className="mt-2 text-[11px] text-indigo-200">{question.explanation || `Correct answer: ${question.options[question.correctAnswer]}`}</p>}
                      </div>)}
                    </div>
                  )}
                  <div className="mt-4 rounded-xl border border-line bg-panel2 p-3">
                    <h4 className="text-[12px] font-bold">Resume improvement — your choice</h4>
                    <p className="mt-1 text-[11px] text-muted">
                      {result.verificationStatus === 'demonstrated'
                        ? `${assessment.skill.label} was demonstrated on the sampled questions. You may choose to keep it on your resume and add accurate evidence.`
                        : result.verificationStatus === 'needs-improvement'
                          ? `${assessment.skill.label} needs more practice based on this short quiz. Review your resume wording yourself; no changes have been made.`
                          : `${assessment.skill.label} was not yet demonstrated in this quiz. This does not prove lack of ability. Review the topic feedback and decide how to describe your experience.`}
                    </p>
                    <Button size="sm" variant="ghost" className="mt-3" onClick={() => { setContent(hydrateContent(resume?.content)); setView('builder'); }}>Review resume wording</Button>
                  </div>
                  <p className="mt-3 text-[10.5px] text-muted">{result.disclaimer} {result.interviewPrep.disclaimer}</p>
                </Card>
              </div>
            );
          })}
          {!verificationResults.length && <Card className="p-8 text-center"><p className="text-[13px] text-muted">No completed report is selected.</p><Button className="mt-3" size="sm" onClick={() => setView('verification')}>Go to skill verification</Button></Card>}
        </div>
      )}
    </div>
  );
}
