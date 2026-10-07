export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

/**
 * Universal fetch wrapper for InternKH API
 */
async function request(endpoint, options = {}) {
  const csrfToken = document.cookie.split('; ').find(cookie => cookie.startsWith('internkh_csrf='))?.split('=')[1];
  const method = options.method || 'GET';
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(csrfToken && !['GET', 'HEAD', 'OPTIONS'].includes(method) ? { 'X-CSRF-Token': decodeURIComponent(csrfToken) } : {}),
    ...options.headers,
  };

  let url = `${API_BASE_URL}${endpoint}`;
  if (options.params) {
    const queryParams = new URLSearchParams();
    Object.entries(options.params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        if (Array.isArray(val)) {
          val.forEach(item => queryParams.append(key, item));
        } else {
          queryParams.append(key, val);
        }
      }
    });
    const queryString = queryParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
  });

  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/me') window.dispatchEvent(new Event('internkh:session-expired'));
    const errorData = await response.json().catch(() => ({}));
    const detail = errorData.detail;
    throw new Error(typeof detail === 'string' ? detail : `Request failed with status ${response.status}`);
  }

  return response.status === 204 ? null : response.json();
}

export const api = {
  get: (endpoint, params = {}) => request(endpoint, { method: 'GET', params }),
  post: (endpoint, data = {}) => request(endpoint, { method: 'POST', body: JSON.stringify(data) }),
  put: (endpoint, data = {}) => request(endpoint, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (endpoint, data = {}) => request(endpoint, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
  login: async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username: email, password }),
      credentials: 'same-origin',
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || 'Unable to sign in');
    return data;
  },
};

export default api;
