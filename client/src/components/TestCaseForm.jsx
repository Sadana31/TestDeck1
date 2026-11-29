import { useState } from 'react';
import { api, run } from '../api.js';
import Attachments from './Attachments.jsx';

export const STATUSES = ['Draft', 'In Review', 'Reviewed'];
export const EMPTY = { description: '', module: '', application: '', steps: [{ page: '', action: '' }], expected_result: '', status: 'Draft' };

export default function TestCaseForm({ initial, onSaved, onClose }) {
  const [tc, setTc] = useState(initial);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setTc({ ...tc, [key]: e.target.value });
  const setStep = (i, key, value) => setTc({ ...tc, steps: tc.steps.map((s, n) => (n === i ? { ...s, [key]: value } : s)) });

  const save = run(async (mode) => {
    setBusy(true);
    try {
      const body = { ...tc, steps: tc.steps.filter((s) => s.page || s.action) };
      const saved = await api(tc.id ? `/test-cases/${tc.id}` : '/test-cases', tc.id ? 'PUT' : 'POST', body);
      await onSaved();
      if (mode === 'add') {
        // Keep module and application: the next case is usually in the same place.
        setTc({ ...EMPTY, module: tc.module, application: tc.application });
        setMessage(`${saved.tc_code} saved. Enter the next one.`);
      } else if (!tc.id) {
        setTc(saved); // stay open so files can be attached
        setMessage(`${saved.tc_code} saved. You can now add attachments.`);
      } else onClose();
    } finally { setBusy(false); }
  });

  const field = (label, node) => <label className="block text-sm font-medium">{label}<div className="mt-1 font-normal">{node}</div></label>;

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save('save'); }}>
      {message && <p className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{message}</p>}
      {field('Description *', <input className="input" required autoFocus value={tc.description} onChange={set('description')} />)}
      <div className="grid gap-3 sm:grid-cols-3">
        {field('Application', <input className="input" value={tc.application} onChange={set('application')} />)}
        {field('Module', <input className="input" value={tc.module} onChange={set('module')} />)}
        {field('Status', <select className="input" value={tc.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>)}
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Test steps</legend>
        {tc.steps.map((s, i) => (
          <div key={i} className="mb-2 flex gap-2">
            <span className="w-5 pt-1.5 text-sm text-slate-500">{i + 1}.</span>
            <input className="input !w-1/3" placeholder="Page" value={s.page} onChange={(e) => setStep(i, 'page', e.target.value)} />
            <input className="input" placeholder="Action, e.g. click Save button" value={s.action} onChange={(e) => setStep(i, 'action', e.target.value)} />
            <button type="button" className="btn" aria-label={`Remove step ${i + 1}`} onClick={() => setTc({ ...tc, steps: tc.steps.filter((_, n) => n !== i) })}>×</button>
          </div>
        ))}
        <button type="button" className="btn" onClick={() => setTc({ ...tc, steps: [...tc.steps, { page: '', action: '' }] })}>+ Step</button>
      </fieldset>
      {field('Expected result', <textarea className="input" rows="3" value={tc.expected_result} onChange={set('expected_result')} />)}
      {tc.id ? <Attachments owner="test-cases" id={tc.id} /> : <p className="text-xs text-slate-500">Save first to add attachments and screenshots.</p>}
      <div className="flex justify-end gap-2">
        <button className="btn-primary" disabled={busy}>Save</button>
        {!tc.id && <button type="button" className="btn" disabled={busy}
          onClick={(e) => e.target.form.reportValidity() && save('add')}>Save and Add</button>}
      </div>
    </form>
  );
}
