import { useEffect, useState, useMemo } from 'react';
import { Search, FolderGit2, Lock, Globe, GitBranch, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { github } from '../../lib/github';
import { formatDate } from '../../lib/utils';
import { cache } from '../../lib/cache';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

export function Repositories(props) {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrivate, setNewPrivate] = useState(true);
  const [autoInit, setAutoInit] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  function refresh(force) {
    if (force) cache.invalidateRepos();
    setLoading(true); setError(null);
    cache.getRepos(function () { return github.listRepos(); }).then(function (data) {
      setRepos(data);
    }).catch(function (e) { setError(e.message); }).finally(function () { setLoading(false); });
  }

  useEffect(function () { refresh(false); }, []);

  const filtered = useMemo(function () {
    return repos.filter(function (r) {
      if (filter === 'private' && !r.private) return false;
      if (filter === 'public' && r.private) return false;
      if (query) {
        const q = query.toLowerCase();
        if (r.name.toLowerCase().indexOf(q) === -1 && (r.description || '').toLowerCase().indexOf(q) === -1) return false;
      }
      return true;
    });
  }, [repos, query, filter]);

  async function submitCreate() {
    const name = newName.trim();
    if (!name) return;
    if (!/^[A-Za-z0-9._-]+$/.test(name)) { toast.push('error', 'Nome invalido.'); return; }
    setCreating(true);
    try {
      await github.createRepo({ name: name, description: newDesc.trim() || null, private: newPrivate, auto_init: autoInit });
      toast.push('success', 'Repositorio criado');
      setShowCreate(false); setNewName(''); setNewDesc(''); setNewPrivate(true); setAutoInit(true);
      refresh(true);
    } catch (e) { toast.push('error', e.message); } finally { setCreating(false); }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleteConfirm !== deleteTarget.name) return;
    setDeleting(true);
    try {
      await github.deleteRepo(deleteTarget.owner.login, deleteTarget.name);
      toast.push('success', 'Repositorio eliminado');
      setDeleteTarget(null); setDeleteConfirm('');
      refresh(true);
    } catch (e) { toast.push('error', e.message); } finally { setDeleting(false); }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={function (e) { setQuery(e.target.value); }} placeholder="Pesquisar repositorios"
            className="w-full h-11 pl-9 pr-3 rounded-lg bg-navy-700/60 border border-electric/15 focus:border-electric outline-none text-sm text-slate-100" />
        </div>
        <button onClick={function () { setShowCreate(true); }}
          className="h-11 px-3 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center gap-1.5 shadow-glow-sm">
          <Plus size={16} /><span className="text-xs">Novo</span>
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[{ k: 'all', l: 'Todos' }, { k: 'public', l: 'Publicos' }, { k: 'private', l: 'Privados' }].map(function (opt) {
          const on = filter === opt.k;
          return (
            <button key={opt.k} onClick={function () { setFilter(opt.k); }}
              className={'px-3 h-8 rounded-full text-xs whitespace-nowrap transition-colors ' + (on ? 'bg-electric text-white' : 'glass text-slate-400 hover:text-slate-200')}>
              {opt.l}
            </button>
          );
        })}
      </div>
      {loading ? <div className="flex justify-center py-16"><Spinner size={28} /></div> :
        error ? <div className="text-red-400 text-sm glass rounded-xl p-4">{error}</div> :
        filtered.length === 0 ? <EmptyState icon={<FolderGit2 size={28} />} title="Nenhum repositorio" description={query ? 'Nada corresponde a pesquisa.' : 'Sem repositorios disponiveis.'} /> :
        <div className="space-y-2">
          {filtered.map(function (r) {
            return (
              <div key={r.id} className="glass rounded-xl p-3.5 flex items-start gap-3 hover:border-electric/40 transition-all">
                <button onClick={function () { props.onOpenRepo(r); }} className="flex-1 flex items-start gap-3 min-w-0 text-left">
                  <div className="w-9 h-9 rounded-lg bg-electric/10 flex items-center justify-center text-electric shrink-0"><FolderGit2 size={16} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-100 truncate">{r.name}</span>
                      {r.private ? <Lock size={12} className="text-amber-400 shrink-0" /> : <Globe size={12} className="text-slate-500 shrink-0" />}
                    </div>
                    {r.description ? <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{r.description}</p> : null}
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-500 flex-wrap">
                      {r.language ? <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-electric" />{r.language}</span> : null}
                      <span className="flex items-center gap-1"><GitBranch size={10} />{r.default_branch}</span>
                      <span>{formatDate(r.updated_at)}</span>
                    </div>
                  </div>
                </button>
                <button onClick={function () { setDeleteTarget(r); setDeleteConfirm(''); }}
                  className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0">
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>}
      <Modal open={showCreate} onClose={function () { if (!creating) setShowCreate(false); }} title="Novo repositorio">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Nome</label>
            <input value={newName} onChange={function (e) { setNewName(e.target.value); }} placeholder="meu-projeto" autoFocus
              className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Descricao</label>
            <input value={newDesc} onChange={function (e) { setNewDesc(e.target.value); }} placeholder="Opcional"
              className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
          </div>
          <div className="flex items-center justify-between glass rounded-lg px-3 py-2.5">
            <span className="text-sm text-slate-200">Privado</span>
            <button onClick={function () { setNewPrivate(!newPrivate); }}
              className={'w-11 h-6 rounded-full transition-colors relative ' + (newPrivate ? 'bg-electric' : 'bg-navy-600')}>
              <span className={'absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ' + (newPrivate ? 'left-[22px]' : 'left-0.5')} />
            </button>
          </div>
          <button onClick={submitCreate} disabled={creating || !newName.trim()}
            className="w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
            {creating ? <><Spinner size={14} /><span>A criar</span></> : <span>Criar repositorio</span>}
          </button>
        </div>
      </Modal>
      <Modal open={!!deleteTarget} onClose={function () { if (!deleting) { setDeleteTarget(null); setDeleteConfirm(''); } }} title="Eliminar repositorio">
        {deleteTarget ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
              <div className="text-xs text-red-300 leading-relaxed">Permanente. <strong className="text-red-200">{deleteTarget.name}</strong> sera eliminado.</div>
            </div>
            <input value={deleteConfirm} onChange={function (e) { setDeleteConfirm(e.target.value); }} placeholder={deleteTarget.name}
              className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-red-500/30 focus:border-red-500 outline-none text-sm text-slate-100 font-mono" />
            <div className="flex gap-2">
              <button onClick={function () { setDeleteTarget(null); setDeleteConfirm(''); }} disabled={deleting}
                className="flex-1 h-11 rounded-lg glass text-slate-300 disabled:opacity-50">Cancelar</button>
              <button onClick={confirmDelete} disabled={deleting || deleteConfirm !== deleteTarget.name}
                className="flex-1 h-11 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40">
                {deleting ? <><Spinner size={14} /><span>A eliminar</span></> : <><Trash2 size={14} /><span>Eliminar</span></>}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
