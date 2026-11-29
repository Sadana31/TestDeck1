import { useCallback, useEffect, useState } from 'react';
import { api, run, upload } from '../api.js';

// owner is "test-cases" or "results". Supports file picking and pasting a screenshot.
export default function Attachments({ owner, id }) {
  const [files, setFiles] = useState([]);
  const load = useCallback(run(async () => setFiles(await api(`/${owner}/${id}/attachments`))), [owner, id]);
  useEffect(() => { load(); }, [load]);
  const add = run(async (list) => { for (const f of list) await upload(owner, id, f); await load(); });

  return (
    <div className="rounded-md border border-dashed border-slate-300 p-3" tabIndex={0}
      onPaste={(e) => e.clipboardData.files.length && add([...e.clipboardData.files])}>
      <p className="mb-2 text-xs text-slate-500">Attachments and screenshots (max 10 MB). Choose files, or click this box and paste a screenshot.</p>
      <input type="file" multiple className="text-sm" onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} />
      <div className="mt-2 flex flex-wrap gap-3">
        {files.map((f) => (
          <div key={f.id} className="w-32 text-xs">
            <a href={`/api/attachments/${f.id}`} target="_blank" rel="noreferrer" className="block break-all text-indigo-600">
              {f.mime_type.startsWith('image/') && <img src={`/api/attachments/${f.id}`} alt="" className="mb-1 h-20 w-32 rounded border object-cover" />}
              {f.file_name}
            </a>
            <button type="button" className="text-red-600"
              onClick={run(async () => { if (confirm(`Delete ${f.file_name}?`)) { await api(`/attachments/${f.id}`, 'DELETE'); await load(); } })}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
