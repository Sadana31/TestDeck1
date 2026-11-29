import { useEffect, useState } from 'react';
import { api, run } from '../api.js';
import { Badge } from '../components/ui.jsx';

const SERIES = [['pass', 'Pass', 'bg-green-600'], ['fail', 'Fail', 'bg-red-600'], ['blocked', 'Blocked', 'bg-amber-500'],
  ['running', 'Running', 'bg-blue-500'], ['not_run', 'Not Run', 'bg-slate-300']];

const Bars = ({ title, data }) => {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {data.map((d) => (
        <div key={d.label} className="mb-2 flex items-center gap-2 text-sm">
          <span className="w-32 truncate">{d.label}</span>
          <div className="flex-1"><div className="h-4 rounded-r bg-indigo-500" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          <span className="w-8 text-right">{d.value}</span>
        </div>
      ))}
      {!data.length && <p className="text-sm text-slate-500">No data yet.</p>}
    </div>
  );
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { run(async () => setData(await api('/dashboard')))(); }, []);
  if (!data) return <p>Loading…</p>;

  const sum = (key) => data.cycles.reduce((n, c) => n + c[key], 0);
  const decided = sum('pass') + sum('fail');
  const tiles = [['Test cases', data.byReview.reduce((n, d) => n + d.value, 0)], ['Cycles', data.cycles.length],
    ['Passed', sum('pass')], ['Failed', sum('fail')], ['Pass rate', decided ? `${Math.round((sum('pass') / decided) * 100)}%` : '–']];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map(([label, value]) => <div key={label} className="card"><div className="text-sm text-slate-500">{label}</div><div className="text-2xl font-bold">{value}</div></div>)}
      </div>
      <p className="text-xs text-slate-500">Passed, failed and pass rate count every cycle. Pass rate = pass ÷ (pass + fail).</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Bars title="Review status" data={data.byReview} />
        <Bars title="Test cases by module" data={data.byModule} />
      </div>
      <div className="card">
        <h2 className="mb-2 font-semibold">Results by cycle</h2>
        <div className="mb-3 flex flex-wrap gap-3 text-xs">
          {SERIES.map(([k, label, color]) => <span key={k} className="flex items-center gap-1"><i className={`h-3 w-3 rounded-sm ${color}`} />{label}</span>)}
        </div>
        {data.cycles.map((c) => (
          <div key={c.id} className="mb-3 text-sm">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <strong>{c.sprint} · Cycle {c.cycle_no}</strong><Badge value={c.status} />
              <span className="text-slate-500">{SERIES.filter(([k]) => c[k]).map(([k, label]) => `${label} ${c[k]}`).join(' · ')}</span>
            </div>
            <div className="flex h-4 gap-0.5 overflow-hidden rounded">
              {SERIES.filter(([k]) => c[k]).map(([k, label, color]) => <div key={k} className={color} title={`${label}: ${c[k]}`} style={{ flex: c[k] }} />)}
            </div>
          </div>
        ))}
        {!data.cycles.length && <p className="text-sm text-slate-500">Create a sprint to see results.</p>}
      </div>
    </div>
  );
}
