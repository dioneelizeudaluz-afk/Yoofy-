import { useEffect, useState } from 'react';
import { GitBranch, Lock, Globe, Clock, FolderGit2 } from 'lucide-react';
import { github } from '../../lib/github';
import { useGitHub } from '../../context/GitHubContext';
import { formatDate } from '../../lib/utils';
import { cache } from '../../lib/cache';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';

export function Dashboard(props) {
  const gh = useGitHub();
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(function () {
    let cancelled = false;
    (async function () {
      try {
        const data = await cache.getRepos(function () { return github.listRepos(); });
        if (!cancelled) setRepos(data);
      } catch (e) { if (!cancelled) setError(e.message); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return function () { cancelled = true; };
  }, []);

  const recent = repos.slice().sort(function (a, b) {
    return new Date(b.updated_at) - new Date(a.updated_at);
  }).slice(0, 6);

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-5">
      <div className="glass rounded-2xl p-4 flex items-center gap-3">
        <img src={gh.user.avatar_url} alt={gh.user.login} className="w-12 h-12 rounded-full ring-2 ring-electric/30" />
        <div className="flex-1 min-w-0">
          <div className="text-sm text-slate-400">Bem-vindo de volta,</div>
          <div className="font-semibold text-slate-100 truncate">{gh.user.name || gh.user.login}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Repos</div>
          <div className="font-semibold text-electric">{repos.length}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat icon={<FolderGit2 size={16} />} label="Total" value={repos.length} />
        <Stat icon={<Lock size={16} />} label="Privados" value={repos.filter(function (r) { return r.private; }).length} />
        <Stat icon={<Globe size={16} />} label="Publicos" value={repos.filter(function (r) { return !r.private; }).length} />
      </div>
      <div>
        <h2 className="font-semibold text-slate-100 flex items-center gap-2 mb-3">
          <Clock size={16} className="text-electric" /> Recentes
        </h2>
        {loading ? <div className="flex justify-center py-10"><Spinner size={28} /></div> :
          error ? <div className="text-red-400 text-sm glass rounded-xl p-4">{error}</div> :
          recent.length === 0 ? <EmptyState icon={<FolderGit2 size={28} />} title="Sem repositorios" description="Cria um repositorio no GitHub para comecar." /> :
          <div className="space-y-2">
            {recent.map(function (r) {
              return (
                <button key={r.id} onClick={function () { props.onOpenRepo(r); }}
                  className="w-full glass rounded-xl p-3.5 text-left hover:border-electric/40 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-electric/10 flex items-center justify-center text-electric shrink-0"><FolderGit2 size={16} /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-100 truncate">{r.name}</span>
                        {r.private ? <Lock size={12} className="text-amber-400 shrink-0" /> : <Globe size={12} className="text-slate-500 shrink-0" />}
                      </div>
                      {r.description ? <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{r.description}</p> : null}
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-500 flex-wrap">
                        {r.language ? <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-electric" />{r.language}</span> : null}
                        <span className="flex items-center gap-1"><GitBranch size={10} />{r.default_branch}</span>
                        <span>{formatDate(r.updated_at)}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>}
      </div>
    </div>
  );
}

function Stat(props) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="text-electric mb-1">{props.icon}</div>
      <div className="text-lg font-semibold text-slate-100">{props.value}</div>
      <div className="text-[11px] text-slate-500">{props.label}</div>
    </div>
  );
}
