// Attachments and screenshots. Files go to disk, details go to Postgres.
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { fail, wrap } from './middleware.js';

const DIR = process.env.UPLOAD_DIR || fileURLToPath(new URL('../uploads', import.meta.url));
const OWNER = { 'test-cases': 'test_case_id', results: 'result_id' };
const INLINE = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export default function files(router, query, rawBody) {
  const column = (req) => {
    if (!OWNER[req.params.owner]) throw fail(404, 'Not found');
    return OWNER[req.params.owner];
  };

  router.get('/:owner/:id/attachments', wrap(async (req, res) => {
    const { rows } = await query(`SELECT id, file_name, mime_type, size_bytes FROM attachments
      WHERE ${column(req)}=$1 ORDER BY id`, [req.params.id]);
    res.json(rows);
  }));

  router.post('/:owner/:id/attachments', rawBody, wrap(async (req, res) => {
    const col = column(req);
    if (!req.body?.length) throw fail(400, 'Empty file');
    const stored = randomUUID(); // never use the uploaded name as a path
    await mkdir(DIR, { recursive: true });
    await writeFile(path.join(DIR, stored), req.body);
    const { rows } = await query(`INSERT INTO attachments (${col}, file_name, stored_name, mime_type, size_bytes)
      VALUES ($1,$2,$3,$4,$5) RETURNING id`, [req.params.id, String(req.query.name || 'file'), stored,
      String(req.query.type || 'application/octet-stream'), req.body.length]);
    res.status(201).json(rows[0]);
  }));

  router.get('/attachments/:id', wrap(async (req, res) => {
    const { rows: [f] } = await query('SELECT * FROM attachments WHERE id=$1', [req.params.id]);
    if (!f) throw fail(404, 'Not found');
    const inline = INLINE.includes(f.mime_type);
    res.set({
      'Content-Type': inline ? f.mime_type : 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.file_name)}`,
      'X-Content-Type-Options': 'nosniff',
    });
    res.sendFile(f.stored_name, { root: path.resolve(DIR) });
  }));

  router.delete('/attachments/:id', wrap(async (req, res) => {
    const { rows: [f] } = await query('DELETE FROM attachments WHERE id=$1 RETURNING stored_name', [req.params.id]);
    if (f) await unlink(path.join(DIR, f.stored_name)).catch(() => {});
    res.json({ ok: true });
  }));
}
