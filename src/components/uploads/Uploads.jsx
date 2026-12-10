import { useEffect, useRef, useState } from 'react';
import { Upload, X, Image as ImageIcon, FileVideo, CheckCircle2, AlertCircle, Folder } from 'lucide-react';
import { github } from '../../lib/github';
import { formatBytes, fileExt } from '../../lib/utils';
import { Spinner } from '../ui/Spinner';
import { useToast } from '../ui/Toast';

const IMG_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'];
const VID_EXT = ['mp4', 'webm', 'mov'];
const MAX_BYTES = 50 * 1024 * 1024;

export function Uploads(props) {
  const repo = props.repo;
  const [queue, setQueue] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [targetFolder, setTargetFolder] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const inputRef = useRef(null);
  const toast = useToast();

  useEffect(function () {
    return function () {
      queue.forEach(function (item) { if (item.preview) URL.revokeObjectURL(item.preview); });
    };
  }, []);

  if (!repo) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center">
        <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mx-auto mb-4 text-electric"><Upload size={28} /></div>
        <h3 className="font-semibold text-slate-100">Seleciona um repositorio</h3>
        <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">Abre um repositorio em Repos para fazer upload.</p>
      </div>
    );
  }

  function addFiles(files) {
    const arr = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const ext = fileExt(f.name);
      if (IMG_EXT.indexOf(ext) === -1 && VID_EXT.indexOf(ext) === -1) { toast.push('error', 'Formato nao suportado: ' + f.name); continue; }
      if (f.size > MAX_BYTES) { toast.push('error', f.name + ' excede 50 MB'); continue; }
      const isImg = IMG_EXT.indexOf(ext) !== -1;
      arr.push({ id: Date.now() + Math.random(), file: f, name: f.name, size: f.size, status: 'pending', preview: isImg ? URL.createObjectURL(f) : null });
    }
    setQueue(function (prev) { return prev.concat(arr); });
  }

  function removeItem(id) {
    setQueue(function (prev) {
      return prev.filter(function (x) {
        if (x.id === id && x.preview) URL.revokeObjectURL(x.preview);
        return x.id !== id;
      });
    });
  }

  async function uploadAll() {
    if (queue.length === 0) return;
    setUploading(true);
    const folder = targetFolder.replace(/^\/+|\/+$/g, '');
    const msgBase = commitMsg.trim() || ('Upload de ' + queue.length + ' ficheiro(s)');
    let ok = 0, fail = 0;
    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      setProgress({ current: i + 1, total: queue.length });
      try {
        const buf = await item.file.arrayBuffer();
        const destPath = folder ? folder + '/' + item.name : item.name;
        await github.uploadViaGitData(repo.owner.login, repo.name, destPath, buf, msgBase + ' - ' + item.name, repo.default_branch);
        ok++;
        setQueue(function (prev) { return prev.map(function (x) { return x.id === item.id ? Object.assign({}, x, { status: 'done' }) : x; }); });
      } catch (e) {
        fail++;
        setQueue(function (prev) { return prev.map(function (x) { return x.id === item.id ? Object.assign({}, x, { status: 'error', error: e.message }) : x; }); });
      }
    }
    setUploading(false);
    setProgress({ current: 0, total: 0 });
    if (ok > 0 && fail === 0) toast.push('success', ok + ' ficheiro(s) enviados');
    else if (ok > 0) toast.push('info', ok + ' ok, ' + fail + ' falharam');
    else toast.push('error', 'Nenhum ficheiro enviado');
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="glass rounded-xl p-4">
        <div className="text-xs text-slate-400 mb-1">Repositorio</div>
        <div className="font-medium text-slate-100">{repo.owner.login}/{repo.name}</div>
      </div>
      <div>
        <label className="text-xs text-slate-400 mb-1.5 block">Pasta destino (opcional)</label>
        <div className="relative">
          <Folder size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={targetFolder} onChange={function (e) { setTargetFolder(e.target.value); }} placeholder="ex: assets/images"
            className="w-full h-11 pl-9 pr-3 rounded-lg bg-navy-700/60 border border-electric/15 focus:border-electric outline-none text-sm text-slate-100" />
        </div>
      </div>
      <div onClick={function () { if (inputRef.current) inputRef.current.click(); }}
        className="glass rounded-xl border-dashed border-2 border-electric/20 p-8 text-center cursor-pointer hover:border-electric/50 transition-colors">
        <Upload size={28} className="text-electric mx-auto mb-2" />
        <div className="text-sm font-medium text-slate-100">Selecionar ficheiros</div>
        <div className="text-xs text-slate-500 mt-1">Imagens e videos - max 50 MB</div>
        <input ref={inputRef} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.mp4,.webm,.mov" className="hidden"
          onChange={function (e) { addFiles(Array.from(e.target.files || [])); e.target.value = ''; }} />
      </div>
      {queue.length > 0 ? (
        <div className="space-y-2">
          {queue.map(function (item) {
            return (
              <div key={item.id} className="glass rounded-lg p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-navy-900/60 flex items-center justify-center shrink-0 overflow-hidden">
                  {item.preview ? <img src={item.preview} alt="" className="w-full h-full object-cover" /> :
                    VID_EXT.indexOf(fileExt(item.name)) !== -1 ? <FileVideo size={16} className="text-amber-400" /> :
                    <ImageIcon size={16} className="text-slate-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-100 truncate">{item.name}</div>
                  <div className="text-[11px] text-slate-500">{formatBytes(item.size)}</div>
                  {item.status === 'error' ? <div className="text-[11px] text-red-400 mt-0.5">{item.error}</div> : null}
                </div>
                {item.status === 'done' ? <CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> : null}
                {item.status === 'error' ? <AlertCircle size={16} className="text-red-400 shrink-0" /> : null}
                {item.status === 'pending' && !uploading ? <button onClick={function () { removeItem(item.id); }} className="p-1 text-slate-500 hover:text-red-400"><X size={14} /></button> : null}
              </div>
            );
          })}
        </div>
      ) : null}
      {queue.length > 0 ? (
        <div className="space-y-2">
          <input value={commitMsg} onChange={function (e) { setCommitMsg(e.target.value); }} placeholder="Mensagem do commit (opcional)"
            className="w-full h-11 px-3 rounded-lg bg-navy-700/60 border border-electric/15 focus:border-electric outline-none text-sm text-slate-100" />
          <button onClick={uploadAll} disabled={uploading}
            className="w-full h-12 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 shadow-glow-sm">
            {uploading ? <><Spinner size={16} /><span>A enviar {progress.current}/{progress.total}</span></> : <span>Enviar {queue.length} ficheiro(s)</span>}
          </button>
        </div>
      ) : null}
    </div>
  );
}
