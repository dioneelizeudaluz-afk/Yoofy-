import { useEffect, useMemo, useState } from 'react';
import { FileCode2, Play, CheckCircle2, XCircle, AlertCircle, RefreshCw, GitBranch, FolderGit2, FileWarning, Loader2 } from 'lucide-react';
import { github } from '../../lib/github';
import { cache } from '../../lib/cache';
import { Spinner } from '../ui/Spinner';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

export function ApplyScreen() {
  const toast = useToast();
  const [repos, setRepos] = useState([]);
  const [reposLoading, setReposLoading] = useState(true);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [showRepoPicker, setShowRepoPicker] = useState(false);
  const [repoSearch, setRepoSearch] = useState('');
  const [payload, setPayload] = useState('');
  const [parsed, setParsed] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState([]);
  const [summary, setSummary] = useState(null);
  const [commitMsg, setCommitMsg] = useState('');

  useEffect(function () {
    let cancelled = false;
    (async function () {
      try { const list = await cache.getRepos(function () { return github.listRepos(); }); if (!cancelled) setRepos(list); }
      catch (e) { if (!cancelled) toast.push('error', e.message); }
      finally { if (!cancelled) setReposLoading(false); }
    })();
    return function () { cancelled = true; };
  }, []);

  function tryParse(text) {
    if (!text.trim()) { setParsed(null); setParseError(null); return; }
    try {
      const obj = JSON.parse(text);
      if (!obj || !Array.isArray(obj.files)) { setParseError('JSON nao tem campo files com array.'); setParsed(null); return; }
      const valid = [];
      for (let i = 0; i < obj.files.length; i++) {
        const f = obj.files[i];
        if (!f || typeof f.path !== 'string' || !f.path) { setParseError('Ficheiro #' + (i + 1) + ' sem path.'); setParsed(null); return; }
        const action = f.action === 'delete' ? 'delete' : f.action === 'update' ? 'update' : 'create';
        if (action !== 'delete' && typeof f.newContent !== 'string') { setParseError('Ficheiro ' + f.path + ' sem newContent.'); setParsed(null); return; }
        valid.push({ path: f.path.replace(/^\/+/, ''), action: action, newContent: action === 'delete' ? '' : f.newContent });
      }
      setParsed({ summary: obj.summary || '', files: valid }); setParseError(null);
    } catch (e) { setParsed(null); setParseError('JSON invalido: ' + e.message); }
  }

  function onPayloadChange(e) { const v = e.target.value; setPayload(v); tryParse(v); }

  const filteredRepos = useMemo(function () {
    if (!repoSearch) return repos;
    const q = repoSearch.toLowerCase();
    return repos.filter(function (r) { return r.full_name.toLowerCase().indexOf(q) !== -1; });
  }, [repos, repoSearch]);

  async function applyPayload() {
    if (!selectedRepo || !parsed) return;
    const branch = selectedRepo.default_branch, owner = selectedRepo.owner.login, repo = selectedRepo.name;
    const autoMsgBase = commitMsg.trim() || (parsed.summary ? parsed.summary.slice(0, 72) : 'Aplicar alteracoes');
    const list = parsed.files.map(function (f) { return { path: f.path, action: f.action, newContent: f.newContent, status: 'pending', error: null }; });
    setProgress(list); setRunning(true); setSummary(null);
    let ok = 0, fail = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i]; const msg = autoMsgBase + ' - ' + f.path;
      try {
        const existingSha = await github.getFileSha(owner, repo, f.path, branch);
        if (f.action === 'delete') {
          if (!existingSha) { list[i] = Object.assign({}, f, { status: 'skipped', error: 'nao existia' }); setProgress(list.slice()); ok++; continue; }
          await github.deleteFile(owner, repo, f.path, msg, branch, existingSha);
          list[i] = Object.assign({}, f, { status: 'done' });
        } else if (existingSha) {
          await github.updateFile(owner, repo, f.path, f.newContent, msg, branch, existingSha);
          list[i] = Object.assign({}, f, { status: 'done' });
        } else {
          await github.createFile(owner, repo, f.path, f.newContent, msg, branch);
          list[i] = Object.assign({}, f, { status: 'done' });
        }
        ok++;
      } catch (e) { list[i] = Object.assign({}, f, { status: 'error', error: e.message }); fail++; }
      setProgress(list.slice());
    }
    setRunning(false); setSummary({ ok: ok, fail: fail, total: list.length }); cache.invalidateRepos();
    if (fail === 0) toast.push('success', 'Aplicados ' + ok);
    else if (ok === 0) toast.push('error', 'Falhas: ' + fail);
    else toast.push('info', ok + ' ok, ' + fail + ' falhas');
  }

  function reset() { setProgress([]); setSummary(null); }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="glass rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-electric"><FolderGit2 size={16} /><span className="text-sm font-medium text-slate-100">Repositorio destino</span></div>
          <button onClick={function () { setShowRepoPicker(true); }} className="text-xs text-electric hover:underline">Alterar</button>
        </div>
        {selectedRepo ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-100 font-medium truncate">{selectedRepo.full_name}</span>
            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1"><GitBranch size={10} />{selectedRepo.default_branch}</span>
          </div>
        ) : (
          <button onClick={function () { setShowRepoPicker(true); }} className="w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2">Escolher repositorio</button>
        )}
      </div>
      <div className="glass rounded-xl p-3 space-y-2">
        <div className="flex items-center gap-2 text-electric"><FileCode2 size={16} /><span className="text-sm font-medium text-slate-100">Cola o JSON (summary + files)</span></div>
        <textarea value={payload} onChange={onPayloadChange} spellCheck={false}
          placeholder={'{\n  "summary": "...",\n  "files": [\n    { "path": "src/App.jsx", "action": "update", "newContent": "..." }\n  ]\n}'}
          className="w-full h-56 p-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-xs font-mono text-slate-100 placeholder:text-slate-600 resize-none" />
        {parseError ? <div className="flex items-start gap-2 text-xs text-red-400 bg-red-500/10 rounded-lg p-2"><AlertCircle size={12} className="mt-0.5 shrink-0" /><span>{parseError}</span></div> :
          parsed ? <div className="text-xs text-slate-400 flex items-center gap-2"><CheckCircle2 size={12} className="text-emerald-400" /><span>{parsed.files.length} ficheiros prontos</span></div> : null}
      </div>
      <div className="glass rounded-xl p-3 space-y-2">
        <label className="text-xs text-slate-400 block">Mensagem de commit (opcional)</label>
        <input value={commitMsg} onChange={function (e) { setCommitMsg(e.target.value); }} placeholder="Deixa vazio para usar o summary"
          className="w-full h-10 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
      </div>
      <button onClick={applyPayload} disabled={running || !selectedRepo || !parsed || parsed.files.length === 0}
        className="w-full h-12 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 shadow-glow-sm">
        {running ? <><Spinner size={16} /><span>A aplicar...</span></> : <><Play size={16} /><span>Aplicar e commitar</span></>}
      </button>
      {progress.length > 0 ? (
        <div className="glass rounded-xl p-3 space-y-1.5">
          <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
            <span>Progresso</span>
            {summary ? <span className="text-[11px] text-slate-500">{summary.ok} ok / {summary.fail} falhas / {summary.total} total</span> : null}
          </div>
          {progress.map(function (f, i) {
            return (
              <div key={i} className="flex items-center gap-2 text-[11px] glass rounded px-2 py-1.5">
                {f.status === 'done' ? <CheckCircle2 size={12} className="text-emerald-400 shrink-0" /> :
                  f.status === 'error' ? <XCircle size={12} className="text-red-400 shrink-0" /> :
                  f.status === 'skipped' ? <FileWarning size={12} className="text-amber-400 shrink-0" /> :
                  running ? <Loader2 size={12} className="text-electric animate-spin shrink-0" /> :
                  <RefreshCw size={12} className="text-slate-500 shrink-0" />}
                <span className="text-slate-300 truncate flex-1">{f.path}</span>
                <span className="text-[10px] text-slate-500 uppercase">{f.action}</span>
                {f.error ? <span className="text-red-400 truncate max-w-[40%]">{f.error}</span> : null}
              </div>
            );
          })}
          {summary && !running ? <button onClick={reset} className="mt-2 w-full h-9 rounded-lg glass text-xs text-slate-300">Limpar</button> : null}
        </div>
      ) : null}
      <Modal open={showRepoPicker} onClose={function () { setShowRepoPicker(false); }} title="Escolher repositorio">
        <div className="space-y-3">
          <input value={repoSearch} onChange={function (e) { setRepoSearch(e.target.value); }} placeholder="Pesquisar"
            className="w-full h-10 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
          {reposLoading ? <div className="flex justify-center py-6"><Spinner size={20} /></div> : (
            <div className="max-h-64 overflow-y-auto space-y-1">
              {filteredRepos.map(function (r) {
                const on = selectedRepo && selectedRepo.id === r.id;
                return (
                  <button key={r.id} onClick={function () { setSelectedRepo(r); setShowRepoPicker(false); }}
                    className={'w-full text-left px-3 py-2 rounded-lg text-sm ' + (on ? 'bg-electric/15 text-electric' : 'hover:bg-white/5 text-slate-200')}>
                    <div className="flex items-center gap-2"><FolderGit2 size={12} /><span className="truncate">{r.full_name}</span></div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
