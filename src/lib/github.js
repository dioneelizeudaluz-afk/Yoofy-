import { session } from './session';
import { arrayBufferToBase64, textToBase64, base64ToText, encodePath } from './utils';

const API = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, init) {
  const opts = init || {};
  const token = session.getToken();
  if (!token) throw new GitHubError('Not connected', 401);
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.headers || {})
    }
  });
  if (!res.ok) {
    let msg = 'Erro GitHub ' + res.status;
    try {
      const body = await res.json();
      if (body && body.message) msg = body.message;
    } catch (e) { /* ignore */ }
    if (res.status === 403 && /rate limit/i.test(msg)) msg = 'Limite de pedidos a API GitHub atingido.';
    else if (res.status === 403) msg = 'Sem permissao. Verifica os scopes do token.';
    if (res.status === 409) msg = 'Conflito de SHA. Recarrega antes de guardar.';
    if (res.status === 401) msg = 'Token invalido ou expirado.';
    if (res.status === 404) msg = 'Recurso nao encontrado.';
    if (res.status === 422 && /name already exists/i.test(msg)) msg = 'Ja existe um repositorio com esse nome.';
    throw new GitHubError(msg, res.status);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const github = {
  async validateToken(token) {
    const res = await fetch(API + '/user', {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) throw new GitHubError(res.status === 401 ? 'Token invalido' : 'Falha na validacao', res.status);
    return res.json();
  },

  getUser: function () { return request('/user'); },

  listRepos: function () {
    return request('/user/repos?sort=updated&per_page=100&affiliation=owner,collaborator,organization_member');
  },

  createRepo: function (payload) {
    return request('/user/repos', { method: 'POST', body: JSON.stringify(payload) });
  },

  deleteRepo: function (owner, repo) {
    return request('/repos/' + owner + '/' + repo, { method: 'DELETE' });
  },

  getRepo: function (owner, repo) { return request('/repos/' + owner + '/' + repo); },

  listBranches: function (owner, repo) {
    return request('/repos/' + owner + '/' + repo + '/branches?per_page=100');
  },

  getContents: function (owner, repo, path, ref) {
    const clean = path || '';
    const q = ref ? '?ref=' + encodeURIComponent(ref) : '';
    return request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(clean) + q);
  },

  getFileText: async function (owner, repo, path, ref) {
    const q = ref ? '?ref=' + encodeURIComponent(ref) : '';
    const data = await request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path) + q);
    return { text: base64ToText(data.content), sha: data.sha };
  },

  getFileMeta: function (owner, repo, path, ref) {
    const q = ref ? '?ref=' + encodeURIComponent(ref) : '';
    return request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path) + q);
  },

  getFileSha: async function (owner, repo, path, ref) {
    try {
      const q = ref ? '?ref=' + encodeURIComponent(ref) : '';
      const data = await request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path) + q);
      if (data && data.sha) return data.sha;
      return null;
    } catch (e) { if (e.status === 404) return null; throw e; }
  },

  createFile: function (owner, repo, path, content, message, branch) {
    return request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path), {
      method: 'PUT',
      body: JSON.stringify({ message: message, content: textToBase64(content), branch: branch })
    });
  },

  updateFile: function (owner, repo, path, content, message, branch, sha) {
    return request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path), {
      method: 'PUT',
      body: JSON.stringify({ message: message, content: textToBase64(content), branch: branch, sha: sha })
    });
  },

  deleteFile: function (owner, repo, path, message, branch, sha) {
    return request('/repos/' + owner + '/' + repo + '/contents/' + encodePath(path), {
      method: 'DELETE',
      body: JSON.stringify({ message: message, sha: sha, branch: branch })
    });
  },

  uploadViaGitData: async function (owner, repo, path, buffer, message, branch) {
    const refData = await request('/repos/' + owner + '/' + repo + '/git/ref/heads/' + encodeURIComponent(branch));
    const parentSha = refData.object.sha;
    const commitData = await request('/repos/' + owner + '/' + repo + '/git/commits/' + parentSha);
    const baseTreeSha = commitData.tree.sha;
    const blobData = await request('/repos/' + owner + '/' + repo + '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({ content: arrayBufferToBase64(buffer), encoding: 'base64' })
    });
    const treeData = await request('/repos/' + owner + '/' + repo + '/git/trees', {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: [{ path: path, mode: '100644', type: 'blob', sha: blobData.sha }]
      })
    });
    const newCommit = await request('/repos/' + owner + '/' + repo + '/git/commits', {
      method: 'POST',
      body: JSON.stringify({ message: message, tree: treeData.sha, parents: [parentSha] })
    });
    await request('/repos/' + owner + '/' + repo + '/git/refs/heads/' + encodeURIComponent(branch), {
      method: 'PATCH',
      body: JSON.stringify({ sha: newCommit.sha, force: false })
    });
    return newCommit;
  },

  createFolder: function (owner, repo, path, branch) {
    const clean = path.replace(/\/$/, '');
    const filePath = clean + '/.gitkeep';
    return github.createFile(owner, repo, filePath, '', 'Criar pasta ' + clean, branch);
  },

  listCommits: function (owner, repo, branch, path) {
    const q = '?sha=' + encodeURIComponent(branch) + '&per_page=30';
    const extra = path ? '&path=' + encodeURIComponent(path) : '';
    return request('/repos/' + owner + '/' + repo + '/commits' + q + extra);
  },

  getCommit: function (owner, repo, sha) {
    return request('/repos/' + owner + '/' + repo + '/commits/' + sha);
  }
};
