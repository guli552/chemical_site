import { ArrowLeft, BookOpen, CheckCircle2, ClipboardList, FileText, FlaskConical, HelpCircle, Link as LinkIcon, Paperclip } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Alert, EmptyState, PageLoader, Spinner } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { useErrorText } from '../hooks/useErrorText';
import { api } from '../services/api';
import { Lang, Topic } from '../types';
import { localizeCategoryName, localizeTopic } from '../utils/helpers';

type Tab = 'theory' | 'examples' | 'tasks' | 'quizzes' | 'materials';

function trJson(obj: Record<string, string> | undefined, lang: string) {
  if (!obj) return '';
  return obj[lang] || obj.tk || obj.en || obj.ru || '';
}

export default function TopicPage() {
  const { categoryId, topicId } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const toast = useToast();
  const err = useErrorText();
  const [tab, setTab] = useState<Tab>('theory');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<any>(null);
  const [quizBusy, setQuizBusy] = useState(false);
  const [taskAnswers, setTaskAnswers] = useState<Record<number, string>>({});
  const [taskResults, setTaskResults] = useState<Record<number, any>>({});
  const [taskBusy, setTaskBusy] = useState<number | null>(null);

  const { data, loading, error } = useAsync(
    () => api.get<any>(`/learn/topics/${topicId}`),
    [topicId],
  );

  const tabs = useMemo(
    () =>
      [
        { id: 'theory' as Tab, label: t('learn.theory'), icon: FileText },
        { id: 'examples' as Tab, label: t('learn.examples'), icon: FlaskConical },
        { id: 'tasks' as Tab, label: t('learn.tasks'), icon: ClipboardList },
        { id: 'quizzes' as Tab, label: t('learn.quizzes'), icon: HelpCircle },
        { id: 'materials' as Tab, label: t('learn.materials'), icon: Paperclip },
      ] as const,
    [t],
  );

  if (loading) return <PageLoader />;
  if (error || !data)
    return (
      <div className="card">
        <EmptyState title={t('learn.notFound')} action={<Link to={`/categories/${categoryId}`} className="btn-ghost">{t('common.back')}</Link>} />
      </div>
    );

  const topic = data.topic as Topic;
  const tt = localizeTopic(topic, lang);
  const catName = localizeCategoryName(topic.categoryTranslations, lang, topic.categoryName);

  const markExamples = () => {
    api.post(`/learn/topics/${topicId}/progress`, { examples: true, percent: 25 }).catch(() => {});
  };

  const submitTask = async (taskId: number) => {
    setTaskBusy(taskId);
    try {
      const r = await api.post<any>(`/learn/tasks/${taskId}/submit`, { answer: taskAnswers[taskId] || '' });
      setTaskResults((s) => ({ ...s, [taskId]: r }));
      toast(t('learn.taskSubmitted'));
    } catch (e) {
      toast(err.text(e), 'error');
    } finally {
      setTaskBusy(null);
    }
  };

  const submitQuiz = async (quizId: number, e: FormEvent) => {
    e.preventDefault();
    setQuizBusy(true);
    setQuizResult(null);
    try {
      const r = await api.post<any>(`/learn/quizzes/${quizId}/submit`, { answers: quizAnswers });
      setQuizResult(r);
      toast(r.passed ? t('learn.quizPassed') : t('learn.quizFailed'));
    } catch (ex) {
      toast(err.text(ex), 'error');
    } finally {
      setQuizBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link to={`/categories/${categoryId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-violet-600 dark:hover:text-cyan-300">
        <ArrowLeft className="h-4 w-4" />
        {catName}
      </Link>

      <div className="card p-6 sm:p-8">
        <div className="text-xs font-semibold uppercase tracking-wider text-violet-500">{catName}</div>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{tt.title}</h1>
        {tt.summary && <p className="mt-2 text-slate-500 dark:text-slate-400">{tt.summary}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="badge bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
            {t('learn.progress')}: {data.progress?.percent ?? 0}%
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-ink-800">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              if (id === 'examples') markExamples();
            }}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              tab === id
                ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'theory' && (
        <section className="card space-y-6 p-6">
          {(data.explanations || []).length === 0 ? (
            <EmptyState icon={FileText} title={t('learn.theoryEmpty')} />
          ) : (
            data.explanations.map((block: any, i: number) => (
              <article key={i} className="prose-content whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                {trJson(block.bodies, lang) || '—'}
              </article>
            ))
          )}
        </section>
      )}

      {tab === 'examples' && (
        <section className="space-y-4">
          {(data.examples || []).length === 0 ? (
            <div className="card"><EmptyState icon={FlaskConical} title={t('learn.examplesEmpty')} /></div>
          ) : (
            data.examples.map((ex: any) => (
              <article key={ex.id} className="card overflow-hidden">
                <div className="border-b border-slate-100 bg-gradient-to-r from-violet-500/10 to-cyan-500/10 px-6 py-4 font-semibold dark:border-white/10">
                  {trJson(ex.title, lang) || t('learn.example')}
                </div>
                <div className="space-y-4 p-6 text-sm">
                  <div>
                    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t('learn.problem')}</div>
                    <div className="whitespace-pre-wrap">{trJson(ex.problem, lang)}</div>
                  </div>
                  <div className="rounded-xl border border-teal-200/60 bg-teal-50/50 p-4 dark:border-teal-500/20 dark:bg-teal-500/5">
                    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-teal-600 dark:text-teal-300">{t('learn.solution')}</div>
                    <div className="whitespace-pre-wrap">{trJson(ex.solution, lang)}</div>
                  </div>
                  <div>
                    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-300">{t('learn.answer')}</div>
                    <div className="font-semibold whitespace-pre-wrap">{trJson(ex.answer, lang)}</div>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {tab === 'tasks' && (
        <section className="space-y-4">
          {(data.tasks || []).length === 0 ? (
            <div className="card"><EmptyState icon={ClipboardList} title={t('learn.tasksEmpty')} /></div>
          ) : (
            data.tasks.map((task: any) => (
              <article key={task.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-semibold">{trJson(task.title, lang)}</h3>
                  <span className="badge bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {task.points} {t('learn.points')} · {t(`learn.difficulty.${task.difficulty || 'MEDIUM'}`)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{trJson(task.body, lang)}</p>
                <div className="mt-4 space-y-2">
                  <textarea
                    className="input min-h-[80px]"
                    placeholder={t('learn.yourAnswer')}
                    value={taskAnswers[task.id] || ''}
                    onChange={(e) => setTaskAnswers((s) => ({ ...s, [task.id]: e.target.value }))}
                  />
                  <button className="btn-primary" disabled={taskBusy === task.id || !(taskAnswers[task.id] || '').trim()} onClick={() => submitTask(task.id)}>
                    {taskBusy === task.id ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                    {t('learn.submitAnswer')}
                  </button>
                  {taskResults[task.id] && (
                    <div className={`text-sm font-medium ${taskResults[task.id].feedback === 'correct' ? 'text-teal-600' : taskResults[task.id].feedback === 'incorrect' ? 'text-rose-500' : 'text-slate-500'}`}>
                      {taskResults[task.id].feedback === 'correct' && t('learn.correct')}
                      {taskResults[task.id].feedback === 'incorrect' && t('learn.incorrect')}
                      {taskResults[task.id].feedback === 'submitted' && t('learn.taskSubmitted')}
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {tab === 'quizzes' && (
        <section className="space-y-4">
          {(data.quizzes || []).length === 0 ? (
            <div className="card"><EmptyState icon={HelpCircle} title={t('learn.quizzesEmpty')} /></div>
          ) : (
            data.quizzes.map((quiz: any) => (
              <form key={quiz.id} onSubmit={(e) => submitQuiz(quiz.id, e)} className="card p-6 space-y-5">
                <div>
                  <h3 className="text-lg font-semibold">{trJson(quiz.title, lang)}</h3>
                  <p className="text-xs text-slate-500">
                    {t('learn.passPercent')}: {quiz.passPercent}%
                    {quiz.timeLimitSec ? ` · ${t('learn.timeLimit')}: ${Math.round(quiz.timeLimitSec / 60)} min` : ''}
                  </p>
                </div>
                {(quiz.questions || []).map((q: any, qi: number) => (
                  <div key={q.id} className="rounded-xl border border-slate-100 p-4 dark:border-white/10">
                    <div className="mb-3 font-medium">
                      {qi + 1}. {trJson(q.text, lang)}
                    </div>
                    <div className="space-y-2">
                      {(q.answers || []).map((a: any) => (
                        <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={quizAnswers[String(q.id)] === a.id}
                            onChange={() => setQuizAnswers((s) => ({ ...s, [String(q.id)]: a.id }))}
                            className="text-violet-600"
                          />
                          {trJson(a.text, lang)}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button className="btn-primary" disabled={quizBusy}>
                  {quizBusy ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  {t('learn.submitQuiz')}
                </button>
                {quizResult && (
                  <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                    <div className="text-lg font-bold">
                      {quizResult.score}/{quizResult.maxScore} ({quizResult.percent}%) —{' '}
                      {quizResult.passed ? t('learn.quizPassed') : t('learn.quizFailed')}
                    </div>
                    <ul className="mt-3 space-y-2 text-sm">
                      {(quizResult.review || []).map((r: any) => (
                        <li key={r.questionId} className={r.correct ? 'text-teal-600' : 'text-rose-500'}>
                          {r.correct ? '✓' : '✗'} {trJson(r.text, lang)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </form>
            ))
          )}
        </section>
      )}

      {tab === 'materials' && (
        <section className="card overflow-hidden">
          {(data.materials || []).length === 0 ? (
            <EmptyState icon={Paperclip} title={t('learn.materialsEmpty')} />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/10">
              {data.materials.map((m: any) => (
                <li key={m.id}>
                  <a href={m.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-6 py-4 hover:bg-slate-50 dark:hover:bg-white/5">
                    <LinkIcon className="h-4 w-4 text-violet-500" />
                    <div>
                      <div className="font-medium">{trJson(m.title, lang) || m.url}</div>
                      <div className="text-xs text-slate-500">{m.kind}</div>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
