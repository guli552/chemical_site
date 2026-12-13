import { ArrowLeft, BookOpen, Plus, Save, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Alert, Field, PageHeader, PageLoader, Spinner } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useErrorText } from '../../hooks/useErrorText';
import { LANGS } from '../../i18n';
import { api } from '../../services/api';
import { Lang, Topic } from '../../types';
import { localizeTopic } from '../../utils/helpers';

type Tab = 'theory' | 'examples' | 'tasks' | 'quizzes' | 'materials';
const emptyTr = () => ({ tk: '', ru: '', en: '' });

export default function TopicContent() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const err = useErrorText();
  const [tab, setTab] = useState<Tab>('theory');
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [explanations, setExplanations] = useState<any[]>([]);
  const [examples, setExamples] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);
  const [langTab, setLangTab] = useState<Lang>('tk');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // forms
  const [expBodies, setExpBodies] = useState(emptyTr());
  const [exForm, setExForm] = useState({ title: emptyTr(), problem: emptyTr(), solution: emptyTr(), answer: emptyTr(), isPublished: true });
  const [taskForm, setTaskForm] = useState({ title: emptyTr(), body: emptyTr(), points: 1, difficulty: 'MEDIUM', taskType: 'OPEN', isPublished: true, correctAnswer: '' });
  const [quizForm, setQuizForm] = useState({ title: emptyTr(), passPercent: 60, isPublished: true });
  const [qForm, setQForm] = useState({ quizId: 0, text: emptyTr(), answers: [{ text: emptyTr(), isCorrect: true }, { text: emptyTr(), isCorrect: false }] });
  const [matForm, setMatForm] = useState({ title: emptyTr(), url: '', kind: 'LINK' });

  const load = async () => {
    setLoading(true);
    try {
      const d = await api.get<any>(`/admin/topics/${id}/content`);
      setTopic(d.topic);
      setExplanations(d.explanations || []);
      setExamples(d.examples || []);
      setTasks(d.tasks || []);
      setQuizzes(d.quizzes || []);
      setMaterials(d.materials || []);
      if (d.quizzes?.[0]) setQForm((s) => ({ ...s, quizId: d.quizzes[0].id }));
    } catch (e) {
      setError(err.text(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (loading) return <PageLoader />;
  if (!topic) return <div className="card p-6"><Alert>{error || t('errors.not_found')}</Alert></div>;

  const tt = localizeTopic(topic, i18n.language);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'theory', label: t('learn.theory') },
    { id: 'examples', label: t('learn.examples') },
    { id: 'tasks', label: t('learn.tasks') },
    { id: 'quizzes', label: t('learn.quizzes') },
    { id: 'materials', label: t('learn.materials') },
  ];

  const LangTabs = () => (
    <div className="mb-3 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
      {LANGS.map((l) => (
        <button type="button" key={l} onClick={() => setLangTab(l)}
          className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold uppercase ${langTab === l ? 'bg-white shadow dark:bg-ink-600' : 'text-slate-500'}`}>
          {l}
        </button>
      ))}
    </div>
  );

  const addExplanation = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api.post(`/admin/topics/${id}/explanations`, { bodies: expBodies, isPublished: true });
      setExpBodies(emptyTr()); toast(t('common.created')); await load();
    } catch (ex) { setError(err.text(ex)); } finally { setBusy(false); }
  };

  const addExample = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post(`/admin/topics/${id}/examples`, exForm);
      setExForm({ title: emptyTr(), problem: emptyTr(), solution: emptyTr(), answer: emptyTr(), isPublished: true });
      toast(t('common.created')); await load();
    } catch (ex) { toast(err.text(ex), 'error'); } finally { setBusy(false); }
  };

  const addTask = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post(`/admin/topics/${id}/tasks`, {
        ...taskForm,
        correctAnswer: taskForm.correctAnswer ? { value: taskForm.correctAnswer } : undefined,
      });
      setTaskForm({ title: emptyTr(), body: emptyTr(), points: 1, difficulty: 'MEDIUM', taskType: 'OPEN', isPublished: true, correctAnswer: '' });
      toast(t('common.created')); await load();
    } catch (ex) { toast(err.text(ex), 'error'); } finally { setBusy(false); }
  };

  const addQuiz = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api.post<{ quiz: any }>(`/admin/topics/${id}/quizzes`, quizForm);
      setQuizForm({ title: emptyTr(), passPercent: 60, isPublished: true });
      setQForm((s) => ({ ...s, quizId: r.quiz.id }));
      toast(t('common.created')); await load();
    } catch (ex) { toast(err.text(ex), 'error'); } finally { setBusy(false); }
  };

  const addQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!qForm.quizId) return toast(t('content.pickQuiz'), 'error');
    setBusy(true);
    try {
      await api.post(`/admin/quizzes/${qForm.quizId}/questions`, { text: qForm.text, answers: qForm.answers });
      setQForm((s) => ({ ...s, text: emptyTr(), answers: [{ text: emptyTr(), isCorrect: true }, { text: emptyTr(), isCorrect: false }] }));
      toast(t('common.created')); await load();
    } catch (ex) { toast(err.text(ex), 'error'); } finally { setBusy(false); }
  };

  const addMaterial = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      await api.post(`/admin/topics/${id}/materials`, matForm);
      setMatForm({ title: emptyTr(), url: '', kind: 'LINK' });
      toast(t('common.created')); await load();
    } catch (ex) { toast(err.text(ex), 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/topics" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300">
        <ArrowLeft className="h-4 w-4" />{t('topicAdmin.title')}
      </Link>
      <PageHeader
        title={tt.title}
        subtitle={t('content.manageSubtitle')}
        actions={<Link to={`/admin/topics/${id}/edit`} className="btn-ghost">{t('common.edit')}</Link>}
      />

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-ink-800">
        {tabs.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === x.id ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
            {x.label}
          </button>
        ))}
      </div>

      {error && <Alert>{error}</Alert>}

      {tab === 'theory' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={addExplanation} className="card space-y-3 p-5">
            <h3 className="font-semibold">{t('content.addTheory')}</h3>
            <LangTabs />
            <textarea className="input min-h-[160px]" value={expBodies[langTab]} onChange={(e) => setExpBodies({ ...expBodies, [langTab]: e.target.value })} placeholder={t('content.theoryPlaceholder')} />
            <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
          </form>
          <div className="card divide-y divide-slate-100 dark:divide-white/10">
            {explanations.length === 0 ? <div className="p-6 text-sm text-slate-500">{t('learn.theoryEmpty')}</div> : explanations.map((b) => (
              <div key={b.sortOrder} className="flex items-start justify-between gap-3 p-4">
                <pre className="max-h-32 flex-1 overflow-auto whitespace-pre-wrap text-sm">{b.bodies[i18n.language] || b.bodies.tk || b.bodies.en || '—'}</pre>
                <button className="btn-icon hover:!text-rose-600" onClick={async () => { await api.del(`/admin/topics/${id}/explanations/${b.sortOrder}`); toast(t('common.deleted')); load(); }}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'examples' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={addExample} className="card space-y-3 p-5">
            <h3 className="font-semibold">{t('content.addExample')}</h3>
            <LangTabs />
            <Field label={t('topicAdmin.topicTitle')}><input className="input" value={exForm.title[langTab]} onChange={(e) => setExForm({ ...exForm, title: { ...exForm.title, [langTab]: e.target.value } })} /></Field>
            <Field label={t('learn.problem')}><textarea className="input min-h-[80px]" value={exForm.problem[langTab]} onChange={(e) => setExForm({ ...exForm, problem: { ...exForm.problem, [langTab]: e.target.value } })} /></Field>
            <Field label={t('learn.solution')}><textarea className="input min-h-[80px]" value={exForm.solution[langTab]} onChange={(e) => setExForm({ ...exForm, solution: { ...exForm.solution, [langTab]: e.target.value } })} /></Field>
            <Field label={t('learn.answer')}><input className="input" value={exForm.answer[langTab]} onChange={(e) => setExForm({ ...exForm, answer: { ...exForm.answer, [langTab]: e.target.value } })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={exForm.isPublished} onChange={(e) => setExForm({ ...exForm, isPublished: e.target.checked })} />{t('topicAdmin.published')}</label>
            <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
          </form>
          <div className="card divide-y divide-slate-100 dark:divide-white/10">
            {examples.map((ex) => (
              <div key={ex.id} className="flex items-start justify-between gap-3 p-4">
                <div className="text-sm"><div className="font-semibold">{ex.title?.[i18n.language] || ex.title?.tk || '—'}</div>
                  <div className="text-slate-500 line-clamp-2">{ex.problem?.[i18n.language] || ex.problem?.tk}</div></div>
                <button className="btn-icon hover:!text-rose-600" onClick={async () => { await api.del(`/admin/examples/${ex.id}`); toast(t('common.deleted')); load(); }}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {examples.length === 0 && <div className="p-6 text-sm text-slate-500">{t('learn.examplesEmpty')}</div>}
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={addTask} className="card space-y-3 p-5">
            <h3 className="font-semibold">{t('content.addTask')}</h3>
            <LangTabs />
            <Field label={t('topicAdmin.topicTitle')}><input className="input" value={taskForm.title[langTab]} onChange={(e) => setTaskForm({ ...taskForm, title: { ...taskForm.title, [langTab]: e.target.value } })} /></Field>
            <Field label={t('content.instructions')}><textarea className="input min-h-[80px]" value={taskForm.body[langTab]} onChange={(e) => setTaskForm({ ...taskForm, body: { ...taskForm.body, [langTab]: e.target.value } })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('learn.points')}><input type="number" min={1} className="input" value={taskForm.points} onChange={(e) => setTaskForm({ ...taskForm, points: Number(e.target.value) })} /></Field>
              <Field label={t('content.taskType')}>
                <select className="input" value={taskForm.taskType} onChange={(e) => setTaskForm({ ...taskForm, taskType: e.target.value })}>
                  <option value="OPEN">OPEN</option><option value="SHORT">SHORT</option><option value="NUMERIC">NUMERIC</option>
                </select>
              </Field>
            </div>
            {(taskForm.taskType === 'SHORT' || taskForm.taskType === 'NUMERIC') && (
              <Field label={t('content.correctAnswer')}><input className="input" value={taskForm.correctAnswer} onChange={(e) => setTaskForm({ ...taskForm, correctAnswer: e.target.value })} /></Field>
            )}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={taskForm.isPublished} onChange={(e) => setTaskForm({ ...taskForm, isPublished: e.target.checked })} />{t('topicAdmin.published')}</label>
            <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
          </form>
          <div className="card divide-y divide-slate-100 dark:divide-white/10">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-start justify-between gap-3 p-4">
                <div className="text-sm"><div className="font-semibold">{task.title?.[i18n.language] || task.title?.tk}</div>
                  <div className="text-xs text-slate-500">{task.points} pts · {task.taskType}</div></div>
                <button className="btn-icon hover:!text-rose-600" onClick={async () => { await api.del(`/admin/tasks/${task.id}`); toast(t('common.deleted')); load(); }}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {tasks.length === 0 && <div className="p-6 text-sm text-slate-500">{t('learn.tasksEmpty')}</div>}
          </div>
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={addQuiz} className="card space-y-3 p-5">
              <h3 className="font-semibold">{t('content.addQuiz')}</h3>
              <LangTabs />
              <Field label={t('topicAdmin.topicTitle')}><input className="input" value={quizForm.title[langTab]} onChange={(e) => setQuizForm({ ...quizForm, title: { ...quizForm.title, [langTab]: e.target.value } })} /></Field>
              <Field label={t('learn.passPercent')}><input type="number" min={0} max={100} className="input" value={quizForm.passPercent} onChange={(e) => setQuizForm({ ...quizForm, passPercent: Number(e.target.value) })} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={quizForm.isPublished} onChange={(e) => setQuizForm({ ...quizForm, isPublished: e.target.checked })} />{t('topicAdmin.published')}</label>
              <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
            </form>
            <form onSubmit={addQuestion} className="card space-y-3 p-5">
              <h3 className="font-semibold">{t('content.addQuestion')}</h3>
              <Field label={t('content.quiz')}>
                <select className="input" value={qForm.quizId} onChange={(e) => setQForm({ ...qForm, quizId: Number(e.target.value) })}>
                  <option value={0}>{t('content.pickQuiz')}</option>
                  {quizzes.map((q) => <option key={q.id} value={q.id}>{q.title?.[i18n.language] || q.title?.tk || `#${q.id}`}</option>)}
                </select>
              </Field>
              <LangTabs />
              <Field label={t('content.questionText')}><input className="input" value={qForm.text[langTab]} onChange={(e) => setQForm({ ...qForm, text: { ...qForm.text, [langTab]: e.target.value } })} /></Field>
              {qForm.answers.map((a, i) => (
                <div key={i} className="flex gap-2">
                  <input className="input flex-1" placeholder={`${t('content.option')} ${i + 1}`} value={a.text[langTab]} onChange={(e) => {
                    const answers = [...qForm.answers];
                    answers[i] = { ...a, text: { ...a.text, [langTab]: e.target.value } };
                    setQForm({ ...qForm, answers });
                  }} />
                  <label className="flex items-center gap-1 text-xs"><input type="radio" name="correct" checked={a.isCorrect} onChange={() => setQForm({ ...qForm, answers: qForm.answers.map((x, j) => ({ ...x, isCorrect: j === i })) })} />{t('content.correct')}</label>
                </div>
              ))}
              <button type="button" className="btn-ghost text-xs" onClick={() => setQForm({ ...qForm, answers: [...qForm.answers, { text: emptyTr(), isCorrect: false }] })}>{t('content.addOption')}</button>
              <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
            </form>
          </div>
          <div className="card divide-y divide-slate-100 dark:divide-white/10">
            {quizzes.map((q) => (
              <div key={q.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold">{q.title?.[i18n.language] || q.title?.tk} <span className="text-xs font-normal text-slate-500">({(q.questions || []).length} Q)</span></div>
                  <button className="btn-icon hover:!text-rose-600" onClick={async () => { await api.del(`/admin/quizzes/${q.id}`); toast(t('common.deleted')); load(); }}><Trash2 className="h-4 w-4" /></button>
                </div>
                <ul className="mt-2 space-y-1 text-sm text-slate-500">
                  {(q.questions || []).map((qq: any, i: number) => (
                    <li key={qq.id} className="flex justify-between gap-2">
                      <span>{i + 1}. {qq.text?.[i18n.language] || qq.text?.tk}</span>
                      <button className="btn-icon h-7 w-7 hover:!text-rose-600" onClick={async () => { await api.del(`/admin/questions/${qq.id}`); load(); }}><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {quizzes.length === 0 && <div className="p-6 text-sm text-slate-500">{t('learn.quizzesEmpty')}</div>}
          </div>
        </div>
      )}

      {tab === 'materials' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={addMaterial} className="card space-y-3 p-5">
            <h3 className="font-semibold">{t('content.addMaterial')}</h3>
            <LangTabs />
            <Field label={t('topicAdmin.topicTitle')}><input className="input" value={matForm.title[langTab]} onChange={(e) => setMatForm({ ...matForm, title: { ...matForm.title, [langTab]: e.target.value } })} /></Field>
            <Field label="URL"><input className="input" value={matForm.url} onChange={(e) => setMatForm({ ...matForm, url: e.target.value })} placeholder="https://… or /uploads/…" /></Field>
            <Field label={t('content.kind')}>
              <select className="input" value={matForm.kind} onChange={(e) => setMatForm({ ...matForm, kind: e.target.value })}>
                {['LINK', 'PDF', 'IMAGE', 'VIDEO', 'OTHER'].map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Plus className="h-4 w-4" />}{t('common.create')}</button>
          </form>
          <div className="card divide-y divide-slate-100 dark:divide-white/10">
            {materials.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div><div className="font-medium">{m.title?.[i18n.language] || m.title?.tk || m.url}</div><div className="text-xs text-slate-500">{m.kind}</div></div>
                <button className="btn-icon hover:!text-rose-600" onClick={async () => { await api.del(`/admin/materials/${m.id}`); toast(t('common.deleted')); load(); }}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {materials.length === 0 && <div className="p-6 text-sm text-slate-500">{t('learn.materialsEmpty')}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
