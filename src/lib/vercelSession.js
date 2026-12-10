let _token = null;

export const vercelSession = {
  setToken: (t) => { _token = t; },
  getToken: () => _token,
  clear: () => { _token = null; },
  has: () => !!_token
};
