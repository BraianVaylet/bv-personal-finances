import { Hono } from 'hono';
import { dbState } from '../db/connection';

export const health = new Hono();

health.get('/', (c) => c.json({ ok: dbState() === 'connected', db: dbState() }));
