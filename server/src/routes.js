import { fail, stats, wrap } from './middleware.js';

// Cycle status is derived from its results, so it can never drift out of sync.
const CYCLES = `
  SELECT c.id, c.sprint_id, c.cycle_no, c.created_at, s.name AS sprint,
    count(r.id)::int AS total,
    count(*) FILTER (WHERE r.status='Pass')::int AS pass,
    count(*) FILTER (WHERE r.status='Fail')::int AS fail,
    count(*) FILTER (WHERE r.status='Blocked')::int AS blocked,
    count(*) FILTER (WHERE r.status='Running')::int AS running,
    count(*) FILTER (WHERE r.status='Not Run')::int AS not_run,
    CASE WHEN count(*) FILTER (WHERE r.status <> 'Not Run') = 0 THEN 'Not Started'
         WHEN count(*) FILTER (WHERE r.status IN ('Not Run','Running')) = 0 THEN 'Completed'
         ELSE 'In Progress' END AS status
  FROM cycles c JOIN sprints s ON s.id=c.sprint_id LEFT JOIN results r ON r.cycle_id=c.id`;
const GROUP = ' GROUP BY c.id, s.name ORDER BY c.id DESC';

const tcValues = (b) => {
  if (!String(b.description || '').trim()) throw fail(400, 'Description is required');
  return [b.description.trim(), b.module || '', b.application || '', JSON.stringify(b.steps || []),
    b.expected_result || '', b.status || 'Draft'];
};

export default function routes(router, query) {
  router.get('/test-cases', wrap(async (req, res) => {
    const { rows } = await query(`SELECT t.*,
      (SELECT count(*)::int FROM attachments a WHERE a.test_case_id=t.id) AS attachment_count
      FROM test_cases t ORDER BY t.id`);
    res.json(rows);
  }));

  router.post('/test-cases', wrap(async (req, res) => {
    const { rows } = await query(`INSERT INTO test_cases
      (description,module,application,steps,expected_result,status)
      VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, tcValues(req.body));
    res.status(201).json(rows[0]);
  }));

  router.put('/test-cases/:id', wrap(async (req, res) => {
    const { rows } = await query(`UPDATE test_cases SET description=$1, module=$2, application=$3,
      steps=$4, expected_result=$5, status=$6, updated_at=now() WHERE id=$7 RETURNING *`,
      [...tcValues(req.body), req.params.id]);
    if (!rows[0]) throw fail(404, 'Test case not found');
    res.json(rows[0]);
  }));

  router.delete('/test-cases/:id', wrap(async (req, res) => {
    await query('DELETE FROM test_cases WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  }));

  router.get('/sprints', wrap(async (req, res) => {
    const { rows } = await query(`SELECT s.*, count(l.test_case_id)::int AS test_count
      FROM sprints s LEFT JOIN sprint_test_cases l ON l.sprint_id=s.id GROUP BY s.id ORDER BY s.id DESC`);
    res.json(rows);
  }));

  // One statement creates the sprint, its test selection, cycle 1 and its results (atomic).
  router.post('/sprints', wrap(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const ids = [...new Set((req.body.testCaseIds || []).map(Number))];
    if (!name || !ids.length) throw fail(400, 'Sprint name and at least one test case are required');
    const { rows } = await query(`
      WITH s AS (INSERT INTO sprints (name) VALUES ($1) RETURNING id),
      picked AS (INSERT INTO sprint_test_cases
        SELECT s.id, x::int FROM s, jsonb_array_elements_text($2::jsonb) x RETURNING test_case_id),
      c AS (INSERT INTO cycles (sprint_id, cycle_no) SELECT id, 1 FROM s RETURNING id),
      r AS (INSERT INTO results (cycle_id, test_case_id) SELECT c.id, picked.test_case_id FROM c, picked)
      SELECT id AS cycle_id FROM c`, [name, JSON.stringify(ids)]);
    res.status(201).json(rows[0]);
  }));

  router.post('/sprints/:id/cycles', wrap(async (req, res) => {
    const { rows } = await query(`
      WITH c AS (INSERT INTO cycles (sprint_id, cycle_no)
        SELECT $1::int, coalesce(max(cycle_no),0)+1 FROM cycles WHERE sprint_id=$1::int RETURNING id),
      r AS (INSERT INTO results (cycle_id, test_case_id)
        SELECT c.id, l.test_case_id FROM c, sprint_test_cases l WHERE l.sprint_id=$1::int)
      SELECT id AS cycle_id FROM c`, [req.params.id]);
    res.status(201).json(rows[0]);
  }));

  router.get('/cycles', wrap(async (req, res) => res.json((await query(CYCLES + GROUP)).rows)));

  router.get('/cycles/:id/results', wrap(async (req, res) => {
    const { rows } = await query(`SELECT r.*, t.tc_code, t.description, t.module, t.application,
      t.steps, t.expected_result FROM results r JOIN test_cases t ON t.id=r.test_case_id
      WHERE r.cycle_id=$1 ORDER BY t.id`, [req.params.id]);
    res.json(rows);
  }));

  router.put('/results/:id', wrap(async (req, res) => {
    const { status, actual_result = '', executed_by = '' } = req.body;
    const { rows } = await query(`UPDATE results SET status=$1::text, actual_result=$2, executed_by=$3,
      started_at = CASE WHEN $1::text='Not Run' THEN NULL
                        WHEN $1::text='Running' AND status<>'Running' THEN now()
                        ELSE started_at END,
      finished_at = CASE WHEN $1::text IN ('Not Run','Running') THEN NULL
                         WHEN status=$1::text THEN finished_at ELSE now() END
      WHERE id=$4 RETURNING *`, [status, actual_result, executed_by, req.params.id]);
    if (!rows[0]) throw fail(404, 'Result not found');
    res.json(rows[0]);
  }));

  router.get('/dashboard', wrap(async (req, res) => {
    const one = async (sql) => (await query(sql)).rows;
    res.json({
      byReview: await one('SELECT status AS label, count(*)::int AS value FROM test_cases GROUP BY status ORDER BY status'),
      byModule: await one(`SELECT coalesce(nullif(module,''),'(none)') AS label, count(*)::int AS value
        FROM test_cases GROUP BY 1 ORDER BY 2 DESC, 1`),
      cycles: await one(CYCLES + GROUP),
    });
  }));

  router.get('/monitor', wrap(async (req, res) => {
    const started = Date.now();
    await query('SELECT 1');
    const dbMs = Date.now() - started;
    const running = (await query(`SELECT r.id, t.tc_code, t.description, r.executed_by, s.name AS sprint, c.cycle_no,
      extract(epoch FROM now()-r.started_at)::int AS seconds
      FROM results r JOIN test_cases t ON t.id=r.test_case_id JOIN cycles c ON c.id=r.cycle_id
      JOIN sprints s ON s.id=c.sprint_id WHERE r.status='Running' ORDER BY r.started_at`)).rows;
    res.json({ dbMs, uptime: Math.round(process.uptime()), requests: stats.requests, errors: stats.errors,
      avgMs: stats.requests ? Math.round(stats.totalMs / stats.requests) : 0, running });
  }));
}
