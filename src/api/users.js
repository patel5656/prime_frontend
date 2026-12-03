import { delay, ApiError } from './client.js';

export const STORAGE_KEY_USERS = 'prime_route_users';
export const STORAGE_KEY_USERS_RBAC = 'primeroute_users_rbac';

export const loadStoredUsers = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw =
        window.localStorage.getItem(STORAGE_KEY_USERS) ||
        window.localStorage.getItem(STORAGE_KEY_USERS_RBAC);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }
  } catch (err) {
    console.error('Failed to read users from localStorage:', err);
  }
  return [];
};

export const persistUsers = (usersList) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const serialized = JSON.stringify(usersList);
      window.localStorage.setItem(STORAGE_KEY_USERS, serialized);
      window.localStorage.setItem(STORAGE_KEY_USERS_RBAC, serialized);
    }
  } catch (err) {
    console.error('Failed to write users to localStorage:', err);
  }
};

export const usersApi = {
  async getUsers() {
    await delay();
    return loadStoredUsers();
  },

  async createUser(userData) {
    await delay();
    const current = loadStoredUsers();

    // Generate unique ID
    const existingIds = current.map((u) => u.id).filter(Boolean);
    let nextNum = current.length + 1;
    while (existingIds.includes(`USR-${String(nextNum).padStart(3, '0')}`)) {
      nextNum++;
    }

    const newUser = {
      id: userData.id || `USR-${String(nextNum).padStart(3, '0')}`,
      lastLogin: 'Never (Invited)',
      status: 'Active',
      avatar: '/placeholders/avatar-default.svg',
      ...userData,
    };

    const updated = [newUser, ...current];
    persistUsers(updated);
    return { ...newUser };
  },

  async updateUser(idOrEmail, updates) {
    await delay();
    const current = loadStoredUsers();
    const index = current.findIndex(
      (u) => u.email === idOrEmail || u.id === idOrEmail || u.name === idOrEmail
    );
    if (index === -1) throw new ApiError(`User "${idOrEmail}" not found`, 404);

    current[index] = { ...current[index], ...updates };
    persistUsers([...current]);
    return { ...current[index] };
  },

  async deleteUser(id) {
    await delay();
    const current = loadStoredUsers();
    const filtered = current.filter((u) => u.id !== id);
    persistUsers(filtered);
    return { success: true };
  },
};

export default usersApi;
