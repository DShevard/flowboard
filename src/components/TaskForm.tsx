import { useState, type FormEvent } from 'react';
import { priorityLabels, statusLabels, type Task, type TaskInput, type Status, type Priority } from '../types';

interface Props { task?: Task; busy: boolean; onSave: (input: TaskInput) => Promise<void>; onCancel: () => void }

export default function TaskForm({ task, busy, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState<Status>(task?.status ?? 'todo');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (title.trim()) await onSave({ title: title.trim(), description: description.trim(), status, priority });
  }

  return <section className="form-panel" aria-labelledby="form-title">
    <div className="section-heading"><h2 id="form-title">{task ? 'Редактирование задачи' : 'Новая задача'}</h2><button className="text-button" onClick={onCancel} disabled={busy}>Закрыть</button></div>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Название<input autoFocus required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} placeholder="Что нужно сделать?" /></label>
        <label>Описание<textarea maxLength={2000} rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Детали, которые помогут начать" /></label>
        <div className="form-row">
          <label>Статус<select value={status} onChange={e => setStatus(e.target.value as Status)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Приоритет<select value={priority} onChange={e => setPriority(e.target.value as Priority)}>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        </div>
        <button className="primary" disabled={!title.trim() || busy}>{busy ? 'Сохраняем…' : 'Сохранить задачу'}</button>
      </fieldset>
    </form>
  </section>;
}
