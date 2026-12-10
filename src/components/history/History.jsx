import { useEffect, useState } from 'react';
import { GitCommit, History as HistoryIcon, User, Calendar } from 'lucide-react';
import { github } from '../../lib/github';
import { formatDate } from '../../lib/utils';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

export function History(props) {
  const repo = props.repo;
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(function () {
    if (!repo) return;
    let cancelled = false;
    setLoading(true);
    github.listCommits(repo.owner.login, repo.name, repo.default_branch).then(function (d) {
      if (!cancelled) setCommits(d);
    }).catch(function (e) { if (!cancelled) setError(e.message); })
      .finally(function () { if (!cancelled) setLoading(false); });
    return function () { cancelled = true; };
  }, [repo]);

  function openDetail(c) {
    setSelected(c); setDetail(null); setDetailLoading(true);
    github.getCommit(repo.owner.login, repo.name, c.sha).then(function (d) { setDetail(d); })
      .catch(function (e) { setDetail({ error: e.message }); })
      .finally(function () { setDetailLoading(false); });
  }

  if (!repo) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <EmptyState icon={<HistoryIcon size={28} />} title="Seleciona um repositorio" description="O historico aparece quando abres um repositorio em Repos." />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
      <div className="glass rounded-xl p-3 text-xs text-slate-400">
        Historico de <span className="text-slate-100 font-medium">{repo.owner.login}/{repo.name}</span> - {repo.default_branch}
      </div>
      {loading ? <div className="flex justify-center py-12"><Spinner size={26} /></div> :
        error ? <div className="text-red-400 text-sm glass rounded-xl p-4">{error}</div> :
        commits.length === 0 ? <EmptyState icon={<GitCommit size={28} />} title="Sem commits" /> :
        <div className="space-y-2">
          {commits.map(function (c) {
            return (
              <button key={c.sha} onClick={function () { openDetail(c); }}
                className="w-full glass rounded-xl p-3 text-left hover:border-electric/40 transition-all">
                <div className="text-sm text-slate-100 line-clamp-2">{c.commit.message.split('\n')[0]}</div>
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 flex-wrap">
                  <span className="flex items-center gap-1"><User size={10} />{c.commit.author.name}</span>
                  <span className="flex items-center gap-1"><Calendar size={10} />{formatDate(c.commit.author.date)}</span>
                  <span className="font-mono text-electric">{c.sha.slice(0, 7)}</span>
                </div>
              </button>
            );
          })}
        </div>}
      <Modal open={!!selected} onClose={function () { setSelected(null); }} title="Detalhe do commit">
        {selected ? (
          <div className="space-y-3">
            <div>
              <div className="text-xs text-slate-500 mb-1">Mensagem</div>
              <div className="text-sm text-slate-100 whitespace-pre-wrap break-words">{selected.commit.message}</div>
            </div>
            <div className="text-xs text-slate-500">
              <div>{selected.commit.author.name} - {formatDate(selected.commit.author.date)}</div>
              <div className="font-mono text-electric mt-1">{selected.sha}</div>
            </div>
            {detailLoading ? <div className="flex justify-center py-4"><Spinner size={20} /></div> :
              detail && detail.error ? <div className="text-red-400 text-xs">{detail.error}</div> :
              detail && detail.files ? (
                <div>
                  <div className="text-xs text-slate-500 mb-1">Ficheiros ({detail.files.length})</div>
                  <div className="space-y-1 max-h-52 overflow-y-auto">
                    {detail.files.map(function (f) {
                      const dot = f.status === 'added' ? 'bg-emerald-400' : f.status === 'removed' ? 'bg-red-400' : 'bg-amber-400';
                      return (
                        <div key={f.filename} className="flex items-center gap-2 text-xs glass rounded px-2 py-1.5">
                          <span className={'w-1.5 h-1.5 rounded-full ' + dot} />
                          <span className="truncate text-slate-300">{f.filename}</span>
                          <span className="ml-auto text-[10px] text-slate-500">{f.status}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
