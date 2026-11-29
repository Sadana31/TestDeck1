import { useEffect, useState } from 'react';
import { api, run } from '../api.js';
import { Badge, Modal } from '../components/ui.jsx';
import TestCaseForm, { EMPTY, STATUSES } from '../components/TestCaseForm.jsx';

const ROW = { description: '', application: '', module: '', expected_result: '', status: 'Draft' };

export default function TestCases() {
  const [list, setList] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState(null); // pop-up
  const [row, setRow] = useState(null); // grid-level add

  const load = run(async () => setList(await api('/test-cases')));
  useEffect(() => { load(); }, []);

  const saveRow = run(async (addAnother) => {
    if (!row.description.trim()) return alert('Description is required');
    await api('/test-cases', 'POST', row);
    setRow(addAnother ? { ...ROW, application: row.application, module: row.module } : null);
    await load();
  });
  const remove = run(async (t) => {
    if (!confirm(`Delete ${t.tc_code}?`)) return;
    await api(`/test-cases/${t.id}`, 'DELETE');
    await load();
  });

  const shown = list.filter((t) => (!status || t.status === status) &&
    [t.tc_code, t.description, t.module, t.application].join(' ').toLowerCase().includes(search.toLowerCase()));
  const cell = (key, placeholder) => (
    <input className="input" placeholder={placeholder} aria-label={placeholder} value={row[key]}
      onChange={(e) => setRow({ ...row, [key]: e.target.value })}
      onKeyDown={(e) => e.key === 'Enter' && !e.repeat && saveRow(true)} />
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">Test case inventory ({shown.length})</h1>
        <input className="input !w-56" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input !w-36" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn" onClick={() => setRow({ ...ROW })}>+ Add row</button>
        <button className="btn-primary" onClick={() => setEditing(EMPTY)}>+ Add New (pop-up)</button>
      </div>
      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[900px]">
          <thead className="border-b bg-slate-100">
            <tr>{['ID', 'Description', 'Application', 'Module', 'Expected result', 'Status', 'Files', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="td whitespace-nowrap font-mono">{t.tc_code}</td>
                <td className="td">{t.description}</td>
                <td className="td">{t.application}</td>
                <td className="td">{t.module}</td>
                <td className="td">{t.expected_result}</td>
                <td className="td"><Badge value={t.status} /></td>
                <td className="td">{t.attachment_count || ''}</td>
                <td className="td whitespace-nowrap text-right">
                  <button className="mr-3 text-indigo-600" onClick={() => setEditing({ ...t })}>Open</button>
                  <button className="text-red-600" onClick={() => remove(t)}>Delete</button>
                </td>
              </tr>
            ))}
            {row && (
              <tr className="bg-indigo-50">
                <td className="td text-slate-500">New</td>
                <td className="td">{cell('description', 'Description *')}</td>
                <td className="td">{cell('application', 'Application')}</td>
                <td className="td">{cell('module', 'Module')}</td>
                <td className="td">{cell('expected_result', 'Expected result')}</td>
                <td className="td">
                  <select className="input" value={row.status} onChange={(e) => setRow({ ...row, status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                </td>
                <td className="td" colSpan="2">
                  <div className="flex justify-end gap-1">
                    <button className="btn-primary" onClick={() => saveRow(false)}>Save</button>
                    <button className="btn whitespace-nowrap" onClick={() => saveRow(true)}>Save and Add</button>
                    <button className="btn" onClick={() => setRow(null)}>Cancel</button>
                  </div>
                </td>
              </tr>
            )}
            {!shown.length && !row && <tr><td className="td text-slate-500" colSpan="8">No test cases to show.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing && (
        <Modal title={editing.id ? `Edit ${editing.tc_code}` : 'New test case'} onClose={() => setEditing(null)}>
          <TestCaseForm initial={editing} onSaved={load} onClose={() => setEditing(null)} />
        </Modal>
      )}
    </>
  );
}
