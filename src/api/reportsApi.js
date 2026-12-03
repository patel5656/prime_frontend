const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const reportsApi = {
  getReportsData: async (filters = {}) => {
    const token = localStorage.getItem('primeroute_access_token');
    const params = new URLSearchParams();
    if (filters.dateRange) params.append('dateRange', filters.dateRange);
    if (filters.vehicleId) params.append('vehicleId', filters.vehicleId);

    const qs = params.toString();
    const res = await fetch(`${API_BASE_URL}/reports${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || 'Failed to fetch reports data from database');
    }
    return json.data;
  }
};

export default reportsApi;
