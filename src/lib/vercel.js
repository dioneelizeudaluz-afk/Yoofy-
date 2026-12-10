import { vercelSession } from './vercelSession';

const API = 'https://api.vercel.com';

export class VercelError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(path, init) {
  const opts = init || {};
  const token = vercelSession.getToken();
  if (!token) throw new VercelError('Sem token Vercel', 401);
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(opts.headers || {})
    }
  });
  let body = null;
  try { body = await res.json(); } catch (e) { /* empty */ }
  if (!res.ok) {
    let msg = 'Erro Vercel ' + res.status;
    if (body && body.error && body.error.message) msg = body.error.message;
    else if (body && body.message) msg = body.message;
    if (res.status === 401) msg = 'Token Vercel invalido ou expirado.';
    if (res.status === 403) msg = 'Sem permissao na Vercel.';
    if (res.status === 404) msg = 'Recurso nao encontrado na Vercel.';
    if (res.status === 409) msg = 'Projeto ja existe na Vercel.';
    throw new VercelError(msg, res.status, body && body.error ? body.error.code : null);
  }
  return body;
}

export const vercel = {
  async validateToken(token) {
    const res = await fetch(API + '/v2/user', { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) throw new VercelError(res.status === 401 ? 'Token Vercel invalido' : 'Falha na validacao', res.status);
    return res.json();
  },

  listProjects: function () {
    return request('/v10/projects?limit=50').then(function (r) { return r && r.projects ? r.projects : []; });
  },

  createProject: function (payload) {
    return request('/v11/projects', { method: 'POST', body: JSON.stringify(payload) });
  },

  createDeployment: function (payload) {
    return request('/v13/deployments', { method: 'POST', body: JSON.stringify(payload) });
  },

  getDeployment: function (id) {
    return request('/v13/deployments/' + encodeURIComponent(id));
  },

  listDeploymentsForProject: function (projectId, limit) {
    const l = limit || 5;
    return request('/v6/deployments?projectId=' + encodeURIComponent(projectId) + '&limit=' + l).then(function (r) {
      return r && r.deployments ? r.deployments : [];
    });
  },

  getDeploymentEvents: function (id) {
    return request('/v3/deployments/' + encodeURIComponent(id) + '/events?builds=1').then(function (r) {
      return Array.isArray(r) ? r : [];
    });
  }
};
