const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function getAuthHeaders() {
  const token = localStorage.getItem('primeroute_access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {})
    }
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const errorMsg = json?.error?.message || json?.message || `Request failed with status ${res.status}`;
    const err = new Error(errorMsg);
    err.status = res.status;
    throw err;
  }
  return json;
}

export const notificationsApi = {
  async getSettings() {
    const res = await request('/notifications/settings');
    return res.data;
  },

  async updateSettings(payload) {
    const res = await request('/notifications/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  async getAlerts({ unresolved = false, sync = true } = {}) {
    const params = new URLSearchParams();
    if (unresolved) params.append('unresolved', 'true');
    if (!sync) params.append('sync', 'false');
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await request(`/notifications/alerts${qs}`);
    return res.data || [];
  },

  async toggleAlertStatus(id, resolved) {
    const res = await request(`/notifications/alerts/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved })
    });
    return res.data;
  }
};

export default notificationsApi;
