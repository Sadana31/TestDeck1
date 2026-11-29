export async function api(path, method = 'GET', body) {
  const isFile = body instanceof Blob;
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': isFile ? 'application/octet-stream' : 'application/json' } : {},
    body: isFile ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
export const upload = (owner, id, file) =>
  api(`/${owner}/${id}/attachments?name=${encodeURIComponent(file.name || 'screenshot.png')}&type=${encodeURIComponent(file.type)}`, 'POST', file);
// Shows API errors to the user instead of failing silently.
export const run = (fn) => async (...args) => { try { await fn(...args); } catch (e) { alert(e.message); } };
