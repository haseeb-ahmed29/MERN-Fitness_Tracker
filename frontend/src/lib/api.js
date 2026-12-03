const base = import.meta.env.VITE_API_BASE || '/api';
let csrfToken = '';
export function setCsrf(value) {
  csrfToken = value || '';
}
export async function api(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const response = await fetch(base + path, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(options.method && options.method !== 'GET' ? { 'X-CSRF-Token': csrfToken } : {}),
      ...options.headers
    },
    body: options.body ? (isForm ? options.body : JSON.stringify(options.body)) : undefined
  });
  const data = await response
    .json()
    .catch(() => ({ message: 'Could not reach the API. Check that the backend is running.' }));
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    error.fields = data.fields;
    if (error.status === 401 && !['/auth/login', '/auth/session'].includes(path))
      window.dispatchEvent(new Event('corex-session-expired'));
    throw error;
  }
  if (data.csrfToken) setCsrf(data.csrfToken);
  return data;
}
export function queryString(values) {
  return new URLSearchParams(
    Object.entries(values).filter(([, value]) => value !== '' && value != null)
  ).toString();
}
export async function downloadReport(values, workspace = '') {
  const response = await fetch(base + workspace + '/reports?' + queryString(values), {
    credentials: 'include'
  });
  if (!response.ok) {
    const data = await response
      .json()
      .catch(() => ({ message: 'Could not download the report. Check that the backend is running.' }));
    throw new Error(data.message || 'Could not download the report.');
  }
  const url = URL.createObjectURL(await response.blob());
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'corex-' + values.type + '.' + values.format;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
