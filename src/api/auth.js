import { ApiError } from './client.js';

export const normalizeAuthRole = (r) => {
  if (!r) return 'rental_operations';
  const lower = String(r).toLowerCase().trim();
  if (lower === 'owner' || lower === 'administrator 1' || lower === 'primary admin') return 'owner';
  if (lower === 'secondary_admin' || lower === 'admin' || lower === 'administrator' || lower === 'administrator 2') return 'secondary_admin';
  if (lower === 'finance' || lower === 'accountant') return 'finance';
  if (lower === 'fleet_maintenance' || lower === 'maintenance' || lower === 'fleet manager' || lower === 'service') return 'fleet_maintenance';
  if (lower === 'rental_operations' || lower === 'operations' || lower === 'operator' || lower === 'employee' || lower === 'rental') return 'rental_operations';
  if (lower === 'readonly_manager' || lower === 'manager' || lower === 'readonly' || lower === 'read-only') return 'readonly_manager';
  return lower;
};

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export const authenticate = async (email, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      const errorMsg = data?.error?.message || 'Authentication failed. Please verify corporate credentials.';
      throw new ApiError(errorMsg, response.status);
    }

    const { accessToken, refreshToken, user } = data.data;

    // Persist JWT session tokens
    if (accessToken) {
      localStorage.setItem('primeroute_access_token', accessToken);
    }
    if (refreshToken) {
      localStorage.setItem('primeroute_refresh_token', refreshToken);
    }
    if (user) {
      localStorage.setItem('primeroute_current_user', JSON.stringify(user));
      localStorage.setItem('primeroute_active_role', user.role);
      localStorage.setItem('primeroute_active_user_id', String(user.id));

      // Immediately fetch and cache permissions for this logged-in user
      try {
        const permsRes = await fetch(`${API_BASE_URL}/users/${user.id}/permissions`, {
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
          }
        });
        const permsJson = await permsRes.json().catch(() => ({}));
        const permissions = permsJson?.data?.permissions;
        if (Array.isArray(permissions) && permissions.length > 0) {
          localStorage.setItem(`primeroute_user_permissions_${user.id}`, JSON.stringify(permissions));
          localStorage.setItem('primeroute_permissions', JSON.stringify(permissions));
        }
      } catch (e) {
        console.warn('Pre-fetch permissions notice:', e.message);
      }
    }

    return user;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    // Fallback if backend server is completely unreachable
    throw new ApiError(
      err.message || 'Cannot connect to authentication server. Please check backend status.',
      503
    );
  }
};

export const authApi = {
  login: authenticate,
  authenticate,
};

export default authApi;

