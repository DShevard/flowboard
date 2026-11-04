import { priorityLabels, statusLabels, type Task, type Status } from '../types';
interface Props { tasks: Task[]; busy: boolean; onEdit: (task: Task) => void; onStatus: (task: Task, status: Status) => void; onDelete: (task: Task) => void }

export default function TaskList({ tasks, busy, onEdit, onStatus, onDelete }: Props) {
  if (!tasks.length) return <div className="empty"><span>◇</span><h2>Здесь пока пусто</h2><p>Создайте задачу или измените фильтры.</p></div>;
  return <div className="task-list">{tasks.map(task => <article className={`task-card ${task.status === 'done' ? 'completed' : ''}`} key={task.id}>
    <div className="task-main"><span className={`priority ${task.priority}`}>{priorityLabels[task.priority]} приоритет</span><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}<small>{new Date(task.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</small></div>
    <div className="task-actions"><select aria-label={`Статус: ${task.title}`} disabled={busy} value={task.status} onChange={e => onStatus(task, e.target.value as Status)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><div><button className="text-button" disabled={busy} onClick={() => onEdit(task)}>Изменить</button><button className="text-button danger" disabled={busy} onClick={() => onDelete(task)}>Удалить</button></div></div>
  </article>)}</div>;
}
