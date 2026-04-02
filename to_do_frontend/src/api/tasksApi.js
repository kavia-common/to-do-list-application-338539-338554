/**
 * API client for the To-Do backend.
 *
 * PUBLIC_INTERFACE
 * Contract:
 * - All methods return parsed JSON on success.
 * - Throws an Error with message from backend on non-2xx responses.
 *
 * Configuration:
 * - Uses REACT_APP_API_BASE_URL if defined, else defaults to http://localhost:3001
 */
// PUBLIC_INTERFACE
export function createTasksApi({ baseUrl }) {
  const resolvedBaseUrl =
    baseUrl || process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001';

  async function request(path, options) {
    const res = await fetch(`${resolvedBaseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : null;

    if (!res.ok) {
      const message =
        (data && (data.message || data.error)) || `Request failed (${res.status})`;
      throw new Error(message);
    }

    return data;
  }

  return {
    async list({ filter, q }) {
      const params = new URLSearchParams();
      if (filter) params.set('filter', filter);
      if (q) params.set('q', q);
      const qs = params.toString() ? `?${params.toString()}` : '';
      return request(`/tasks${qs}`, { method: 'GET' });
    },
    async create({ title }) {
      return request('/tasks', { method: 'POST', body: JSON.stringify({ title }) });
    },
    async update({ id, patch }) {
      return request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(patch) });
    },
    async toggle({ id }) {
      return request(`/tasks/${id}/toggle`, { method: 'PATCH' });
    },
    async remove({ id }) {
      return request(`/tasks/${id}`, { method: 'DELETE' });
    },
  };
}
