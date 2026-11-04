import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';

const dataFile = fileURLToPath(new URL('./data/tasks.json', import.meta.url));
const server = await createApp(dataFile);
server.listen(3001, '127.0.0.1', () => console.log('FlowBoard API: http://127.0.0.1:3001/api/tasks'));
