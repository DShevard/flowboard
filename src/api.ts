import type { Task, TaskInput } from './types';

async function request<T>(path = '', options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/tasks${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? `Ошибка HTTP ${response.status}`);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export const api = {
  list: () => request<Task[]>(),
  create: (task: TaskInput) => request<Task>('', { method: 'POST', body: JSON.stringify(task) }),
  update: (id: string, task: Partial<TaskInput>) => request<Task>(`/${id}`, { method: 'PATCH', body: JSON.stringify(task) }),
  remove: (id: string) => request<void>(`/${id}`, { method: 'DELETE' }),
};
