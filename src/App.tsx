import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api';
import { statusLabels, priorityLabels, type Task, type TaskInput, type Status, type Priority } from './types';
import TaskForm from './components/TaskForm';
import TaskList from './components/TaskList';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Task | 'new' | null>(null);
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [priority, setPriority] = useState<Priority | 'all'>('all');

  async function load() {
    setLoading(true); setError('');
    try { setTasks(await api.list()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось загрузить задачи'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function mutate(action: () => Promise<void>) {
    setBusy(true); setError('');
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось сохранить изменения'); }
    finally { setBusy(false); }
  }
  async function save(input: TaskInput) {
    await mutate(async () => {
      if (form && form !== 'new') {
        const updated = await api.update(form.id, input);
        setTasks(current => current.map(task => task.id === updated.id ? updated : task));
      } else {
        const created = await api.create(input);
        setTasks(current => [created, ...current]);
      }
      setForm(null);
    });
  }
  function changeStatus(task: Task, next: Status) {
    void mutate(async () => {
      const updated = await api.update(task.id, { status: next });
      setTasks(current => current.map(item => item.id === updated.id ? updated : item));
    });
  }
  function remove(task: Task) {
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
    void mutate(async () => { await api.remove(task.id); setTasks(current => current.filter(item => item.id !== task.id)); if (form !== 'new' && form?.id === task.id) setForm(null); });
  }

  const done = tasks.filter(task => task.status === 'done').length;
  const progress = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const filtered = tasks.filter(task => (status === 'all' || task.status === status) && (priority === 'all' || task.priority === priority));
  const list = (items: Task[]) => <TaskList tasks={items} busy={busy} onEdit={setForm} onStatus={changeStatus} onDelete={remove} />;

  return <div className="app-shell">
    <aside className="sidebar"><Link className="brand" to="/dashboard"><span className="brand-icon">f.</span>flowboard<span className="brand-dot">●</span></Link><p className="nav-label">РАБОЧЕЕ ПРОСТРАНСТВО</p><nav aria-label="Главная навигация"><NavLink to="/dashboard"><span>◫</span>Обзор</NavLink><NavLink to="/tasks"><span>☷</span>Задачи<span className="nav-count">{tasks.length}</span></NavLink></nav><div className="sidebar-footer"><span className="avatar">DS</span><div>Моё пространство<small>Локальный учебный проект</small></div></div></aside>
    <main><header className="topbar"><span>Workspace <span className="slash">/</span> Мои задачи</span><span className="project-badge">T-SHAPE · 01</span></header><div className="page">
      <div className="page-heading"><div><p className="eyebrow">МЕНЬШЕ ШУМА. БОЛЬШЕ ДЕЛА.</p><h1>Держите фокус.</h1><p className="subtitle">Все ваши задачи — в одном спокойном месте.</p></div><button className="primary" disabled={busy} onClick={() => setForm('new')}>＋ Новая задача</button></div>
      {error && <div className="error" role="alert">{error}<button onClick={() => void load()} disabled={busy}>Повторить загрузку</button></div>}
      {form && <TaskForm key={form === 'new' ? 'new' : form.id} task={form === 'new' ? undefined : form} busy={busy} onSave={save} onCancel={() => setForm(null)} />}
      {loading ? <p className="loading" role="status">Загружаем задачи…</p> : <Routes>
        <Route path="/dashboard" element={<>
          <section className="stats" aria-label="Статистика">{[
            ['Всего задач', tasks.length, 'Всё под контролем', 'neutral'],
            ['В работе', tasks.filter(t => t.status === 'in-progress').length, 'Шаг за шагом к результату', 'purple'],
            ['Завершено', done, 'Маленькие победы считаются', 'green'],
          ].map(([label, value, caption, color]) => <article className={`stat ${color}`} key={label}><span>{label}</span><strong>{value}</strong><small>{caption}</small></article>)}</section>
          <section className="progress-panel"><div><h2>Ваш прогресс</h2><p>{done} из {tasks.length} задач завершено</p></div><strong>{progress}%</strong><progress max={100} value={progress} aria-label="Доля выполненных задач" /></section>
          <div className="section-heading"><h2>Последние задачи <span className="count">{tasks.length}</span></h2><Link to="/tasks">Все задачи →</Link></div>{list(tasks.slice(0, 4))}
        </>} />
        <Route path="/tasks" element={<><div className="section-heading"><h2>Все задачи <span className="count">{filtered.length}</span></h2><span className="muted">Сначала новые</span></div><div className="filters"><label>Статус<select value={status} onChange={e => setStatus(e.target.value as Status | 'all')}><option value="all">Все статусы</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Приоритет<select value={priority} onChange={e => setPriority(e.target.value as Priority | 'all')}><option value="all">Все приоритеты</option>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>{list(filtered)}</>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>}
      <footer>FLOWBOARD <span>Немного ясности для больших идей.</span></footer>
    </div></main>
  </div>;
}
