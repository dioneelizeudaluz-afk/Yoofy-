const TTL_MS = 5 * 60 * 1000;
const store = {
  repos: { value: null, at: 0, promise: null },
  projects: { value: null, at: 0, promise: null }
};

function isFresh(entry) { return entry.value !== null && Date.now() - entry.at < TTL_MS; }

async function load(entry, loader) {
  if (isFresh(entry)) return entry.value;
  if (entry.promise) return entry.promise;
  entry.promise = loader().then(function (v) {
    entry.value = v; entry.at = Date.now(); entry.promise = null; return v;
  }).catch(function (e) { entry.promise = null; throw e; });
  return entry.promise;
}

export const cache = {
  getRepos: function (loader) { return load(store.repos, loader); },
  getProjects: function (loader) { return load(store.projects, loader); },
  invalidateRepos: function () { store.repos.value = null; store.repos.at = 0; store.repos.promise = null; },
  invalidateProjects: function () { store.projects.value = null; store.projects.at = 0; store.projects.promise = null; },
  invalidateAll: function () { cache.invalidateRepos(); cache.invalidateProjects(); }
};
