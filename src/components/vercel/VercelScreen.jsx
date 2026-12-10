import { useEffect, useState } from 'react';
import { Rocket, Plus, RefreshCw, AlertCircle, CheckCircle2, Clock, XCircle, Play, FileText, LogOut, GitBranch, Eye, ExternalLink, Copy, Check } from 'lucide-react';
import { vercel, VercelError } from '../../lib/vercel';
import { vercelSession } from '../../lib/vercelSession';
import { github } from '../../lib/github';
import { cache } from '../../lib/cache';
import { Spinner } from '../ui/Spinner';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';

export function VercelScreen() {
  const toast = useToast();
  const [tokenReady, setTokenReady] = useState(vercelSession.has());
  const [tokenInput, setTokenInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectsError, setProjectsError] = useState(null);
  const [latestMap, setLatestMap] = useState({});
  const [showImport, setShowImport] = useState(false);
  const [ghRepos, setGhRepos] = useState([]);
  const [ghReposLoading, setGhReposLoading] = useState(false);
  const [importSearch, setImportSearch] = useState('');
  const [importSelected, setImportSelected] = useState(null);
  const [importName, setImportName] = useState('');
  const [importing, setImporting] = useState(false);
  const [deployTarget, setDeployTarget] = useState(null);
  const [deployBranch, setDeployBranch] = useState('main');
  const [deploying, setDeploying] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState(null);
  const [statusEvents, setStatusEvents] = useState(null);
  const [previewTarget, setPreviewTarget] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(function () { if (tokenReady) loadProjects(false); }, [tokenReady]);

  async function connectVercel() {
    const t = tokenInput.trim();
    if (!t) return;
    setConnecting(true); setConnectError(null);
    try {
      await vercel.validateToken(t);
      vercelSession.setToken(t);
      cache.invalidateProjects();
      setTokenReady(true); setTokenInput('');
      toast.push('success', 'Vercel conectado');
    } catch (e) { setConnectError(e.message); } finally { setConnecting(false); }
  }

  function disconnectVercel() {
    vercelSession.clear(); cache.invalidateProjects();
    setTokenReady(false); setProjects([]); setLatestMap({}); setProjectsError(null);
  }

  async function loadProjects(force) {
    if (force) cache.invalidateProjects();
    setLoadingProjects(true); setProjectsError(null);
    try {
      const list = await cache.getProjects(function () { return vercel.listProjects(); });
      setProjects(list);
      const results = await Promise.all(list.map(function (p) {
        return vercel.listDeploymentsForProject(p.id, 1)
          .then(function (deps) { return { id: p.id, latest: deps && deps.length ? deps[0] : null }; })
          .catch(function () { return { id: p.id, latest: null }; });
      }));
      const map = {}; results.forEach(function (r) { map[r.id] = r.latest; });
      setLatestMap(map);
    } catch (e) { setProjectsError(e.message); } finally { setLoadingProjects(false); }
  }

  async function openImport() {
    setImportSelected(null); setImportName(''); setImportSearch(''); setShowImport(true);
    if (ghRepos.length === 0) {
      setGhReposLoading(true);
      try { const repos = await cache.getRepos(function () { return github.listRepos(); }); setGhRepos(repos); }
      catch (e) { toast.push('error', 'Nao foi possivel listar repos GitHub: ' + e.message); }
      finally { setGhReposLoading(false); }
    }
  }

  function pickRepo(r) { setImportSelected(r); setImportName(r.name.toLowerCase().replace(/[^a-z0-9-]/g, '-')); }

  async function submitImport() {
    if (!importSelected) return;
    const name = importName.trim();
    if (!name) { toast.push('error', 'Nome do projeto invalido.'); return; }
    setImporting(true);
    try {
      await vercel.createProject({ name: name, framework: null, gitRepository: { type: 'github', repo: importSelected.full_name } });
      toast.push('success', 'Projeto importado'); setShowImport(false); cache.invalidateProjects(); loadProjects(false);
    } catch (e) { toast.push('error', e instanceof VercelError ? e.message : 'Falha ao importar: ' + e.message); } finally { setImporting(false); }
  }

  function openDeploy(project) {
    setDeployTarget(project);
    setDeployBranch(project.link && project.link.productionBranch ? project.link.productionBranch : 'main');
  }

  async function submitDeploy() {
    if (!deployTarget) return;
    setDeploying(true);
    try {
      const payload = { name: deployTarget.name, project: deployTarget.id, target: 'production' };
      if (deployTarget.link && deployTarget.link.repoId) payload.gitSource = { type: 'github', repoId: deployTarget.link.repoId, ref: deployBranch };
      const dep = await vercel.createDeployment(payload);
      toast.push('success', 'Deploy iniciado');
      setDeployTarget(null);
      const id = dep.uid || dep.id; if (id) openStatusById(id);
      cache.invalidateProjects(); loadProjects(false);
    } catch (e) { toast.push('error', e.message); } finally { setDeploying(false); }
  }

  async function openStatusById(id) {
    setStatusTarget({ id: id }); setStatusData(null); setStatusError(null); setStatusEvents(null);
    await pollStatus(id);
  }

  function openStatusFor(project) {
    const latest = latestMap[project.id];
    if (latest && (latest.uid || latest.id)) openStatusById(latest.uid || latest.id);
    else toast.push('info', 'Sem deployments');
  }

  async function pollStatus(id) {
    setStatusLoading(true); setStatusError(null);
    try {
      const d = await vercel.getDeployment(id); setStatusData(d);
      if (d.readyState === 'ERROR') { try { const ev = await vercel.getDeploymentEvents(id); setStatusEvents(ev); } catch (e) { /* ignore */ } }
    } catch (e) { setStatusError(e.message); } finally { setStatusLoading(false); }
  }

  async function refreshStatus() { if (statusTarget) await pollStatus(statusTarget.id); }

  function closeStatus() { setStatusTarget(null); setStatusData(null); setStatusError(null); setStatusEvents(null); }

  function openPreview(project) {
    const latest = latestMap[project.id];
    if (!latest || !latest.url) { toast.push('info', 'Sem URL publico'); return; }
    setPreviewTarget({ project: project, url: latest.url, state: latest.readyState || latest.state });
  }

  async function copyUrl(url, key) {
    const full = url.indexOf('http') === 0 ? url : 'https://' + url;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(full);
      else { const ta = document.createElement('textarea'); ta.value = full; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); }
      setCopiedId(key); toast.push('success', 'Link copiado');
      setTimeout(function () { setCopiedId(null); }, 1800);
    } catch (e) { toast.push('error', 'Nao foi possivel copiar'); }
  }

  if (!tokenReady) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-electric"><Rocket size={18} /><span className="font-semibold text-slate-100">Conectar Vercel</span></div>
          <p className="text-xs text-slate-400 leading-relaxed">Cola o teu Personal Token Vercel. O token fica apenas em memoria.</p>
          <input type="password" value={tokenInput} onChange={function (e) { setTokenInput(e.target.value); }} placeholder="vercel_token_..."
            autoComplete="off" spellCheck={false}
            className="w-full h-12 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none font-mono text-sm text-slate-100" />
          {connectError ? (
            <div className="flex items-start gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg p-2.5"><AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{connectError}</span></div>
          ) : null}
          <button onClick={connectVercel} disabled={connecting || !tokenInput.trim()}
            className="w-full h-12 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
            {connecting ? <><Spinner size={16} /><span>A conectar</span></> : <><Rocket size={16} /><span>Conectar Vercel</span></>}
          </button>
        </div>
      </div>
    );
  }

  const filteredGh = ghRepos.filter(function (r) {
    if (!importSearch) return true;
    return r.full_name.toLowerCase().indexOf(importSearch.toLowerCase()) !== -1;
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="flex gap-2">
        <button onClick={function () { loadProjects(true); }} className="flex-1 h-11 rounded-lg glass text-sm inline-flex items-center justify-center gap-2"><RefreshCw size={14} /><span>Atualizar</span></button>
        <button onClick={openImport} className="flex-1 h-11 rounded-lg bg-electric hover:bg-electric-deep text-white text-sm font-medium inline-flex items-center justify-center gap-2"><Plus size={14} /><span>Importar</span></button>
        <button onClick={disconnectVercel} className="h-11 px-3 rounded-lg glass text-slate-400 hover:text-red-400"><LogOut size={14} /></button>
      </div>
      {loadingProjects ? <div className="flex justify-center py-12"><Spinner size={26} /></div> :
        projectsError ? <div className="text-red-400 text-sm glass rounded-xl p-4">{projectsError}</div> :
        projects.length === 0 ? <EmptyState icon={<Rocket size={28} />} title="Sem projetos Vercel" description="Importa um repositorio GitHub para comecar." /> :
        <div className="space-y-2">
          {projects.map(function (p) {
            const latest = latestMap[p.id];
            const state = latest ? latest.readyState || latest.state : null;
            const url = latest && latest.url ? latest.url : null;
            const canPreview = url && state === 'READY';
            return (
              <div key={p.id} className="glass rounded-xl p-3.5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-electric/10 flex items-center justify-center text-electric shrink-0"><Rocket size={16} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><span className="font-medium text-slate-100 truncate">{p.name}</span><Badge state={state} /></div>
                    {p.link && p.link.repo ? <div className="text-[11px] text-slate-500 truncate mt-0.5">{p.link.repo}</div> : null}
                    {url ? (
                      <button onClick={function () { copyUrl(url, 'card-' + p.id); }} className="text-[11px] text-electric hover:underline truncate mt-0.5 inline-flex items-center gap-1 max-w-full">
                        {copiedId === 'card-' + p.id ? <Check size={10} className="shrink-0" /> : <Copy size={10} className="shrink-0" />}<span className="truncate">{url}</span>
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={function () { openDeploy(p); }} className="h-9 rounded-lg bg-electric hover:bg-electric-deep text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"><Play size={12} /><span>Deploy</span></button>
                  <button onClick={function () { openStatusFor(p); }} disabled={!latest} className="h-9 rounded-lg glass text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><FileText size={12} /><span>Estado</span></button>
                  <button onClick={function () { openPreview(p); }} disabled={!canPreview} className="h-9 rounded-lg glass text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-40"><Eye size={12} /><span>Preview</span></button>
                </div>
              </div>
            );
          })}
        </div>}
      <Modal open={showImport} onClose={function () { if (!importing) setShowImport(false); }} title="Importar repositorio">
        <div className="space-y-3">
          {ghReposLoading ? <div className="flex justify-center py-6"><Spinner size={22} /></div> : (
            <>
              <input value={importSearch} onChange={function (e) { setImportSearch(e.target.value); }} placeholder="Pesquisar"
                className="w-full h-10 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
              <div className="max-h-52 overflow-y-auto space-y-1">
                {filteredGh.map(function (r) {
                  const on = importSelected && importSelected.id === r.id;
                  return (
                    <button key={r.id} onClick={function () { pickRepo(r); }}
                      className={'w-full text-left px-3 py-2 rounded-lg text-sm ' + (on ? 'bg-electric/15 text-electric' : 'hover:bg-white/5 text-slate-200')}>
                      <div className="flex items-center gap-2"><GitBranch size={12} /><span className="truncate">{r.full_name}</span></div>
                    </button>
                  );
                })}
              </div>
              {importSelected ? (
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Nome do projeto Vercel</label>
                  <input value={importName} onChange={function (e) { setImportName(e.target.value); }}
                    className="w-full h-10 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
                </div>
              ) : null}
            </>
          )}
          <button onClick={submitImport} disabled={importing || !importSelected || !importName.trim()}
            className="w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
            {importing ? <><Spinner size={14} /><span>A importar</span></> : <span>Importar projeto</span>}
          </button>
        </div>
      </Modal>
      <Modal open={!!deployTarget} onClose={function () { if (!deploying) setDeployTarget(null); }} title="Deploy">
        {deployTarget ? (
          <div className="space-y-3">
            <div className="text-sm text-slate-200">Projeto: <span className="font-medium">{deployTarget.name}</span></div>
            <input value={deployBranch} onChange={function (e) { setDeployBranch(e.target.value); }} placeholder="main"
              className="w-full h-10 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
            <button onClick={submitDeploy} disabled={deploying || !deployBranch.trim()}
              className="w-full h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
              {deploying ? <><Spinner size={14} /><span>A iniciar</span></> : <><Play size={14} /><span>Deploy {deployBranch}</span></>}
            </button>
          </div>
        ) : null}
      </Modal>
      <Modal open={!!statusTarget} onClose={closeStatus} title="Estado do deployment">
        {statusTarget ? (
          <div className="space-y-3">
            {statusLoading ? <div className="flex justify-center py-6"><Spinner size={22} /></div> :
              statusError ? <div className="text-red-400 text-sm">{statusError}</div> :
              statusData ? (
                <>
                  <div className="flex items-center gap-2"><Badge state={statusData.readyState || statusData.state} /><span className="text-sm text-slate-200 truncate">{statusData.url || statusData.name}</span></div>
                  {statusData.url ? (
                    <div className="flex gap-2">
                      <button onClick={function () { copyUrl(statusData.url, 'status'); }} className="flex-1 h-9 rounded-lg glass text-xs inline-flex items-center justify-center gap-1.5">
                        {copiedId === 'status' ? <Check size={12} /> : <Copy size={12} />}<span>{copiedId === 'status' ? 'Copiado' : 'Copiar link'}</span>
                      </button>
                      <a href={'https://' + statusData.url} target="_blank" rel="noopener noreferrer" className="flex-1 h-9 rounded-lg bg-electric hover:bg-electric-deep text-white text-xs inline-flex items-center justify-center gap-1.5"><ExternalLink size={12} /><span>Abrir</span></a>
                    </div>
                  ) : null}
                  {statusData.readyState === 'ERROR' && statusEvents ? (
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">Logs</div>
                      <div className="max-h-52 overflow-y-auto glass rounded-lg p-2 font-mono text-[11px] text-red-300 whitespace-pre-wrap break-words">
                        {statusEvents.filter(function (e) { return e.type === 'stderr' || e.level === 'error'; }).map(function (e, i) { return <div key={i}>{e.text || e.payload && e.payload.text || ''}</div>; })}
                      </div>
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <button onClick={refreshStatus} className="flex-1 h-10 rounded-lg glass text-sm inline-flex items-center justify-center gap-1.5"><RefreshCw size={12} /><span>Atualizar</span></button>
                    <button onClick={closeStatus} className="flex-1 h-10 rounded-lg bg-electric hover:bg-electric-deep text-white text-sm font-medium">Fechar</button>
                  </div>
                </>
              ) : null}
          </div>
        ) : null}
      </Modal>
      <Modal open={!!previewTarget} onClose={function () { setPreviewTarget(null); }} title={previewTarget ? previewTarget.project.name : ''}>
        {previewTarget ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 min-w-0"><Badge state={previewTarget.state} /><span className="text-[11px] text-slate-500 truncate">{previewTarget.url}</span></div>
            <div className="rounded-lg overflow-hidden border border-electric/15 bg-white" style={{ height: '45vh' }}>
              <iframe title="preview-vercel" src={'https://' + previewTarget.url} className="w-full h-full border-0" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={function () { copyUrl(previewTarget.url, 'preview'); }} className="h-10 rounded-lg glass text-sm inline-flex items-center justify-center gap-1.5">
                {copiedId === 'preview' ? <Check size={14} /> : <Copy size={14} />}<span>{copiedId === 'preview' ? 'Copiado' : 'Copiar link'}</span>
              </button>
              <a href={'https://' + previewTarget.url} target="_blank" rel="noopener noreferrer" className="h-10 rounded-lg bg-electric hover:bg-electric-deep text-white text-sm font-medium inline-flex items-center justify-center gap-1.5"><ExternalLink size={14} /><span>Abrir</span></a>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function Badge(props) {
  const s = props.state;
  if (!s) return <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700/40 text-slate-400 inline-flex items-center gap-1"><Clock size={10} /><span>Sem deploy</span></span>;
  if (s === 'READY') return <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 inline-flex items-center gap-1"><CheckCircle2 size={10} /><span>READY</span></span>;
  if (s === 'ERROR' || s === 'CANCELED') return <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 inline-flex items-center gap-1"><XCircle size={10} /><span>{s}</span></span>;
  return <span className="text-[10px] px-2 py-0.5 rounded-full bg-electric/15 text-electric inline-flex items-center gap-1"><Clock size={10} /><span>{s}</span></span>;
}
