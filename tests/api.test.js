import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createApp } from '../server/app.js';

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'flowboard-'));
  const file = join(dir, 'tasks.json');
  const server = await createApp(file);
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api/tasks`;
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(dir, { recursive: true, force: true }); });
  const request = (path = '', method = 'GET', value) => fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, ...(value === undefined ? {} : { body: JSON.stringify(value) }) });
  return { request, file };
}

test('CRUD and persistence across server restart', async t => {
  const { request, file } = await setup(t);
  assert.equal((await (await request()).json()).length, 4);
  const created = await request('', 'POST', { title: '  Learn React  ' });
  assert.equal(created.status, 201);
  const task = await created.json(); assert.equal(task.title, 'Learn React');
  assert.equal(task.status, 'todo');
  const updated = await request(`/${task.id}`, 'PATCH', { status: 'done', priority: 'high' });
  assert.equal((await updated.json()).status, 'done');
  const second = await createApp(file); second.listen(0, '127.0.0.1'); await once(second, 'listening');
  try {
    const saved = await (await fetch(`http://127.0.0.1:${second.address().port}/api/tasks/${task.id}`)).json();
    assert.equal(saved.priority, 'high');
  } finally { await new Promise(resolve => second.close(resolve)); }
  assert.equal((await request(`/${task.id}`, 'DELETE')).status, 204);
  assert.equal((await request(`/${task.id}`)).status, 404);
});

test('invalid data is rejected without modifying storage', async t => {
  const { request } = await setup(t);
  for (const input of [{ title: '' }, { title: 'x', status: 'bogus' }, { title: 'x', id: 'override' }, null, []]) {
    assert.equal((await request('', 'POST', input)).status, 400);
  }
  const response = await request('', 'PUT', {}); assert.equal(response.status, 405);
  assert.equal((await (await request()).json()).length, 4);
});

test('concurrent creations retain every task', async t => {
  const { request } = await setup(t);
  const responses = await Promise.all(Array.from({ length: 12 }, (_, i) => request('', 'POST', { title: `Task ${i}` })));
  assert.ok(responses.every(response => response.status === 201));
  assert.equal((await (await request()).json()).length, 16);
});
