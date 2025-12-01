const DEFAULT_BASE = 'http://localhost:4000/api/crm';

export const CRM_API_BASE = (import.meta.env.VITE_CRM_API_BASE || DEFAULT_BASE).replace(/\/$/, '');

function buildUrl(path, params) {
  const normalized = String(path || '').replace(/^\/+/, '');
  const url = new URL(normalized, CRM_API_BASE + '/');
  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

async function request(method, path, { params, body } = {}) {
  const url = buildUrl(path, params);
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const resp = await fetch(url, init);
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data?.success === false) {
    const msg = data?.message || `Request failed (${resp.status})`;
    const err = new Error(msg);
    err.status = resp.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export async function fetchCustomers(params) {
  const data = await request('GET', 'customers', { params });
  return data.data;
}

export async function fetchCustomerDetail(id) {
  const data = await request('GET', `customers/${id}`);
  return data.data;
}

export async function fetchInteractions(id, params) {
  const data = await request('GET', `customers/${id}/interactions`, { params });
  return data.data;
}

export async function createInteraction(id, payload) {
  const data = await request('POST', `customers/${id}/interactions`, { body: payload });
  return data.data?.interaction || data.data;
}

export async function updateCustomer(id, payload) {
  const data = await request('PUT', `customers/${id}`, { body: payload });
  return data.data?.customer || data.data;
}

export function buildExportUrl(params) {
  return buildUrl('customers/export', params);
}

export async function fetchMetrics() {
  const data = await request('GET', 'metrics');
  return data.data;
}

export async function fetchConfig() {
  const data = await request('GET', 'config');
  return data.data;
}
