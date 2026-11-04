import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const statuses = ['todo', 'in-progress', 'done'];
const priorities = ['low', 'medium', 'high'];
const seed = [
  { title: 'Разобрать общую картину frontend', description: 'HTML, CSS, JavaScript, компоненты и взаимодействие с API.', status: 'done', priority: 'medium' },
  { title: 'Запустить FlowBoard локально', description: 'Поднять API и Vite. Создать первую собственную задачу.', status: 'in-progress', priority: 'high' },
  { title: 'Разобрать package.json и vite.config.ts', description: 'Понять зависимости, npm scripts и проксирование запросов.', status: 'todo', priority: 'medium' },
  { title: 'Добавить поиск по названию', description: 'Самостоятельная модификация после разбора проекта.', status: 'todo', priority: 'low' },
];

function validate(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return 'Ожидается JSON-объект';
  if (Object.keys(input).some(key => !['title', 'description', 'status', 'priority'].includes(key))) return 'Неизвестное поле';
  if ((!partial || 'title' in input) && (typeof input.title !== 'string' || !input.title.trim() || input.title.length > 120)) return 'Название: от 1 до 120 символов';
  if ('description' in input && (typeof input.description !== 'string' || input.description.length > 2000)) return 'Описание: не более 2000 символов';
  if ('status' in input && !statuses.includes(input.status)) return 'Неизвестный статус';
  if ('priority' in input && !priorities.includes(input.priority)) return 'Неизвестный приоритет';
  return null;
}

async function body(request) {
  let data = '';
  for await (const chunk of request) {
    data += chunk;
    if (Buffer.byteLength(data) > 16000) throw Object.assign(new Error('Слишком большой запрос'), { status: 413 });
  }
  try { return JSON.parse(data); }
  catch { throw Object.assign(new Error('Некорректный JSON'), { status: 400 }); }
}

// Single-process queue prevents concurrent writes from overwriting each other.
export async function createApp(dataFile) {
  await mkdir(dirname(dataFile), { recursive: true });
  try { await readFile(dataFile, 'utf8'); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(dataFile, JSON.stringify(seed.map(task => ({ ...task, id: randomUUID(), createdAt: new Date().toISOString() })), null, 2));
  }
  let queue = Promise.resolve();
  async function persist(tasks) {
    await writeFile(`${dataFile}.tmp`, JSON.stringify(tasks, null, 2));
    await rename(`${dataFile}.tmp`, dataFile);
  }
  async function handle(request, response) {
    function json(status, value) {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(value === undefined ? undefined : JSON.stringify(value));
    }
    try {
      const path = new URL(request.url, 'http://localhost').pathname;
      const match = path.match(/^\/api\/tasks(?:\/([a-zA-Z0-9-]+))?\/?$/);
      if (!match) return json(404, { error: 'Маршрут не найден' });
      const id = match[1];
      const method = request.method;
      const tasks = JSON.parse(await readFile(dataFile, 'utf8'));
      if (method === 'GET' && !id) return json(200, tasks);
      if (!id && method === 'POST') {
        const input = await body(request);
        const error = validate(input);
        if (error) return json(400, { error });
        const task = { description: '', status: 'todo', priority: 'medium', ...input, title: input.title.trim(), id: randomUUID(), createdAt: new Date().toISOString() };
        tasks.unshift(task); await persist(tasks); return json(201, task);
      }
      if (id && (method === 'PATCH' || method === 'DELETE' || method === 'GET')) {
        const index = tasks.findIndex(task => task.id === id);
        if (index === -1) return json(404, { error: 'Задача не найдена' });
        if (method === 'GET') return json(200, tasks[index]);
        if (method === 'DELETE') { tasks.splice(index, 1); await persist(tasks); return json(204); }
        const input = await body(request);
        const error = validate(input, true);
        if (error) return json(400, { error });
        tasks[index] = { ...tasks[index], ...input, ...('title' in input ? { title: input.title.trim() } : {}) };
        await persist(tasks); return json(200, tasks[index]);
      }
      return json(405, { error: 'Метод не поддерживается' });
    } catch (error) {
      if (!error.status) console.error(error);
      if (!response.headersSent) json(error.status ?? 500, { error: error.status ? error.message : 'Ошибка сервера' });
      else response.end();
    }
  }
  return createServer((request, response) => {
    queue = queue.then(() => handle(request, response)).catch(error => { console.error(error); response.end(); });
  });
}
