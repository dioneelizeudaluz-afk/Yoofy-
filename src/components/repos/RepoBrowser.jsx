import { useEffect, useState } from 'react';
import { ChevronLeft, Folder, FileText, Image as ImageIcon, GitBranch, FolderPlus, FilePlus, Trash2, RefreshCw, ChevronRight } from 'lucide-react';
import { github } from '../../lib/github';
import { formatBytes, fileExt, isBinaryExt } from '../../lib/utils';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

export function RepoBrowser(props) {
  const repo = props.repo;
  const [path, setPath] = useState('');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [branch, setBranch] = useState(repo.default_branch);
  const [branches, setBranches] = useState([]);
  const [showBranch, setShowBranch] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showFileModal, setShowFileModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [working, setWorking] = useState(false);
  const [selected, setSelected] = useState(null);
  const toast = useToast();

  useEffect(function () {
    github.listBranches(repo.owner.login, repo.name).then(setBranches).catch(function () {});
  }, [repo]);

  function load(p, ref) {
    const targetPath = p !== undefined ? p : path;
    const targetRef = ref !== undefined ? ref : branch;
    setLoading(true); setError(null);
    github.getContents(repo.owner.login, repo.name, targetPath, targetRef).then(function (data) {
      const arr = Array.isArray(data) ? data : [data];
      arr.sort(function (a, b) {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      setEntries(arr); setPath(targetPath);
    }).catch(function (e) { setError(e.message); }).finally(function () { setLoading(false); });
  }

  useEffect(function () { load('', branch); }, [repo.name, branch]);

  function goUp() {
    if (!path) { if (props.onClose) props.onClose(); return; }
    const parts = path.split('/').filter(function (x) { return x; });
    parts.pop();
    load(parts.join('/'));
  }

  function handleEntry(entry) {
    if (entry.type === 'dir') { load(entry.path); return; }
    if (entry.type === 'file') {
      const ext = fileExt(entry.name);
      if (isBinaryExt(ext)) setSelected(entry);
      else props.onOpenFile({ path: entry.path, sha: entry.sha, name: entry.name, branch: branch, repo: repo });
    }
  }

  async function createFolder() {
    if (!newName.trim()) return;
    setWorking(true);
    try {
      const full = path ? path + '/' + newName.trim() : newName.trim();
      await github.createFolder(repo.owner.login, repo.name, full, branch);
      toast.push('success', 'Pasta criada');
      setShowFolderModal(false); setNewName(''); load(path);
    } catch (e) { toast.push('error', e.message); } finally { setWorking(false); }
  }

  async function createFile() {
    if (!newName.trim()) return;
    setWorking(true);
    try {
      const full = path ? path + '/' + newName.trim() : newName.trim();
      await github.createFile(repo.owner.login, repo.name, full, '', 'Criar ' + full, branch);
      toast.push('success', 'Ficheiro criado');
      setShowFileModal(false); setNewName(''); load(path);
    } catch (e) { toast.push('error', e.message); } finally { setWorking(false); }
  }

  async function deleteEntry(entry) {
    const ok = window.confirm('Eliminar ' + entry.name + '?');
    if (!ok) return;
    try {
      await github.deleteFile(repo.owner.login, repo.name, entry.path, 'Eliminar ' + entry.path, branch, entry.sha);
      toast.push('success', 'Eliminado'); load(path);
    } catch (e) { toast.push('error', e.message); }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
      <div className="flex items-center gap-2">
        <button onClick={goUp} className="p-2 rounded-lg glass hover:bg-white/5"><ChevronLeft size={16} /></button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-slate-100 truncate">{repo.name}</div>
          <div className="text-[11px] text-slate-500 truncate">/{path || '(raiz)'}</div>
        </div>
        <button onClick={function () { load(path); }} className="p-2 rounded-lg glass hover:bg-white/5"><RefreshCw size={14} /></button>
      </div>
      <div className="flex gap-2">
        <button onClick={function () { setShowBranch(true); }} className="flex-1 glass rounded-lg px-3 h-9 text-xs flex items-center gap-2">
          <GitBranch size={12} className="text-electric" /><span className="truncate">{branch}</span>
        </button>
        <button onClick={function () { setNewName(''); setShowFolderModal(true); }} className="px-3 h-9 rounded-lg glass text-xs flex items-center gap-1.5">
          <FolderPlus size={12} /><span>Pasta</span>
        </button>
        <button onClick={function () { setNewName(''); setShowFileModal(true); }} className="px-3 h-9 rounded-lg glass text-xs flex items-center gap-1.5">
          <FilePlus size={12} /><span>Ficheiro</span>
        </button>
      </div>
      {loading ? <div className="flex justify-center py-12"><Spinner size={26} /></div> :
        error ? <div className="text-red-400 text-sm glass rounded-xl p-4">{error}</div> :
        entries.length === 0 ? <EmptyState icon={<Folder size={28} />} title="Pasta vazia" description="Cria um ficheiro ou pasta para comecar." /> :
        <div className="space-y-1.5">
          {entries.map(function (entry) {
            const isDir = entry.type === 'dir';
            const binary = !isDir && isBinaryExt(fileExt(entry.name));
            return (
              <div key={entry.path} className="flex items-center gap-2 glass rounded-lg px-3 py-2.5">
                <button onClick={function () { handleEntry(entry); }} className="flex-1 flex items-center gap-2.5 min-w-0 text-left">
                  {isDir ? <Folder size={16} className="text-electric shrink-0" /> :
                    binary ? <ImageIcon size={16} className="text-amber-400 shrink-0" /> :
                    <FileText size={16} className="text-slate-400 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-100 truncate">{entry.name}</div>
                    {!isDir ? <div className="text-[10px] text-slate-500">{formatBytes(entry.size)}</div> : null}
                  </div>
                  {isDir ? <ChevronRight size={14} className="text-slate-600" /> : null}
                </button>
                <button onClick={function () { deleteEntry(entry); }} className="p-1.5 text-slate-600 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
            );
          })}
        </div>}
      <Modal open={showFolderModal} onClose={function () { setShowFolderModal(false); }} title="Nova pasta">
        <input value={newName} onChange={function (e) { setNewName(e.target.value); }} placeholder="nome-da-pasta" autoFocus
          className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
        <button onClick={createFolder} disabled={working || !newName.trim()}
          className="mt-3 w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {working ? <Spinner size={14} /> : null}<span>Criar</span>
        </button>
      </Modal>
      <Modal open={showFileModal} onClose={function () { setShowFileModal(false); }} title="Novo ficheiro">
        <input value={newName} onChange={function (e) { setNewName(e.target.value); }} placeholder="ex: index.html" autoFocus
          className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
        <button onClick={createFile} disabled={working || !newName.trim()}
          className="mt-3 w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium disabled:opacity-50 inline-flex items-center justify-center gap-2">
          {working ? <Spinner size={14} /> : null}<span>Criar</span>
        </button>
      </Modal>
      <Modal open={showBranch} onClose={function () { setShowBranch(false); }} title="Escolher branch">
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {branches.map(function (b) {
            const on = b.name === branch;
            return (
              <button key={b.name} onClick={function () { setBranch(b.name); setShowBranch(false); }}
                className={'w-full text-left px-3 py-2 rounded-lg text-sm ' + (on ? 'bg-electric/15 text-electric' : 'hover:bg-white/5 text-slate-200')}>
                {b.name}
              </button>
            );
          })}
        </div>
      </Modal>
      <Modal open={!!selected} onClose={function () { setSelected(null); }} title={selected ? selected.name : ''}>
        {selected ? (
          <div className="space-y-3">
            <div className="text-sm text-slate-400">{formatBytes(selected.size)}</div>
            <a href={selected.download_url} target="_blank" rel="noopener noreferrer"
              className="block w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center">Abrir</a>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
