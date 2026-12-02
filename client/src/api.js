const BASE = import.meta.env.VITE_API_URL || '/api';

let token = localStorage.getItem('lm_token');

export const getToken = () => token;

// Reads the expiry time (ms since epoch) from the JWT payload. This only decides when the app
// logs you out; the server always checks the signature and expiry itself.
export const tokenExpiry = (t = token) => {
  try {
    const part = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(part));
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null;
  }
};

export const setToken = (t) => {
  token = t;
  if (t) localStorage.setItem('lm_token', t);
  else localStorage.removeItem('lm_token');
};

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }

  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/auth/login') && !path.startsWith('/admin/login')) {
      window.dispatchEvent(new Event('lm:unauthorized'));
    }
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b ?? {}),
  del: (p) => request('DELETE', p),
};
