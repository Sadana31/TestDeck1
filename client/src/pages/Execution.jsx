import { useEffect, useState } from 'react';
import { api, run } from '../api.js';
import { Badge, Modal } from '../components/ui.jsx';
import Attachments from '../components/Attachments.jsx';

const SPRINT_SIZE = 5;

export default function Execution() {
  const [cycles, setCycles] = useState([]);
  const [cycleId, setCycleId] = useState(null);
  const [results, setResults] = useState([]);
  const [picker, setPicker] = useState(null);
  const [active, setActive] = useState(null);
  const [tester, setTester] = useState('');

  const loadCycles = run(async () => {
    const data = await api('/cycles');
    setCycles(data);
    setCycleId((id) => id ?? data[0]?.id ?? null);
  });
  const loadResults = run(async () => setResults(cycleId ? await api(`/cycles/${cycleId}/results`) : []));
  useEffect(() => { loadCycles(); }, []);
  useEffect(() => { loadResults(); }, [cycleId]);
  const cycle = cycles.find((c) => c.id === cycleId);

  const openPicker = run(async () => setPicker({ name: '', ids: [], cases: await api('/test-cases') }));
  const toggle = (id) => setPicker({ ...picker, ids: picker.ids.includes(id) ? picker.ids.filter((x) => x !== id) : [...picker.ids, id] });
  const createSprint = run(async () => {
    const { cycle_id } = await api('/sprints', 'POST', { name: picker.name, testCaseIds: picker.ids });
    setPicker(null); await loadCycles(); setCycleId(cycle_id);
  });
  const newCycle = run(async () => {
    const { cycle_id } = await api(`/sprints/${cycle.sprint_id}/cycles`, 'POST', {});
    await loadCycles(); setCycleId(cycle_id);
  });
  const record = run(async (status) => {
    const saved = await api(`/results/${active.id}`, 'PUT', { status, actual_result: active.actual_result, executed_by: active.executed_by || tester });
    setActive({ ...active, ...saved });
    await Promise.all([loadResults(), loadCycles()]);
  });

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Sprints and execution cycles</h1>
        <button className="btn-primary" onClick={openPicker}>+ New sprint</button>
      </div>
      <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
        <aside className="space-y-2">
          {cycles.map((c) => (
            <button key={c.id} onClick={() => setCycleId(c.id)} className={`card block w-full text-left ${c.id === cycleId ? '!border-indigo-600 ring-1 ring-indigo-600' : ''}`}>
              <div className="font-medium">{c.sprint}</div>
              <div className="mb-1 text-sm text-slate-500">Cycle {c.cycle_no} · {c.total - c.not_run - c.running}/{c.total} done</div>
              <Badge value={c.status} />
            </button>
          ))}
          {!cycles.length && <p className="text-sm text-slate-500">No sprints yet.</p>}
        </aside>
        {cycle && (
          <section className="card min-w-0 overflow-x-auto">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="mr-auto font-semibold">{cycle.sprint} · Cycle {cycle.cycle_no}</h2>
              <input className="input !w-40" placeholder="Tester name" value={tester} onChange={(e) => setTester(e.target.value)} />
              <button className="btn" onClick={newCycle}>Start new cycle</button>
            </div>
            <table className="w-full">
              <thead className="border-b"><tr>{['ID', 'Description', 'Result', 'Tester', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y">
                {results.map((r) => (
                  <tr key={r.id}>
                    <td className="td whitespace-nowrap font-mono">{r.tc_code}</td>
                    <td className="td">{r.description}</td>
                    <td className="td"><Badge value={r.status} /></td>
                    <td className="td">{r.executed_by}</td>
                    <td className="td text-right"><button className="btn" onClick={() => setActive({ ...r })}>Execute</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      {picker && (
        <Modal title="New sprint" onClose={() => setPicker(null)}>
          <input className="input mb-2" autoFocus placeholder="Sprint name, e.g. Sprint 12" value={picker.name} onChange={(e) => setPicker({ ...picker, name: e.target.value })} />
          <p className="mb-2 text-sm">Choose up to {SPRINT_SIZE} test cases ({picker.ids.length}/{SPRINT_SIZE} selected)</p>
          <div className="max-h-72 overflow-y-auto rounded border">
            {picker.cases.map((t) => (
              <label key={t.id} className="flex items-center gap-2 border-b px-3 py-2 text-sm">
                <input type="checkbox" checked={picker.ids.includes(t.id)} onChange={() => toggle(t.id)}
                  disabled={!picker.ids.includes(t.id) && picker.ids.length >= SPRINT_SIZE} />
                <span className="font-mono">{t.tc_code}</span><span className="mr-auto">{t.description}</span><Badge value={t.status} />
              </label>
            ))}
          </div>
          <button className="btn-primary mt-3" disabled={!picker.name.trim() || !picker.ids.length} onClick={createSprint}>Create sprint and cycle 1</button>
        </Modal>
      )}

      {active && (
        <Modal title={`Execute ${active.tc_code}`} onClose={() => setActive(null)}>
          <p className="mb-2">{active.description} <Badge value={active.status} /></p>
          <p className="text-sm text-slate-500">{active.application} / {active.module}</p>
          <ol className="my-3 list-decimal space-y-1 pl-5 text-sm">
            {active.steps.map((s, i) => <li key={i}><strong>{s.page}</strong>{s.page && ': '}{s.action}</li>)}
          </ol>
          <p className="mb-3 text-sm"><strong>Expected:</strong> {active.expected_result}</p>
          <textarea className="input mb-3" rows="3" placeholder="Actual result / notes" value={active.actual_result}
            onChange={(e) => setActive({ ...active, actual_result: e.target.value })} />
          <Attachments owner="results" id={active.id} />
          <div className="mt-3 flex flex-wrap gap-2">
            {[['Running', 'Start'], ['Pass', 'Pass'], ['Fail', 'Fail'], ['Blocked', 'Blocked'], ['Not Run', 'Reset']].map(([s, label]) => (
              <button key={s} className="btn" onClick={() => record(s)}>{label}</button>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
