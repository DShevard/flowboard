export type Status = 'todo' | 'in-progress' | 'done';
export type Priority = 'low' | 'medium' | 'high';
export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  createdAt: string;
}
export type TaskInput = Pick<Task, 'title' | 'description' | 'status' | 'priority'>;
export const statusLabels: Record<Status, string> = {
  todo: 'К выполнению', 'in-progress': 'В работе', done: 'Готово',
};
export const priorityLabels: Record<Priority, string> = {
  low: 'Низкий', medium: 'Средний', high: 'Высокий',
};
