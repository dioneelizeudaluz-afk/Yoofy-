import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Smartphone, Monitor, Maximize2, X, AlertCircle } from 'lucide-react';
import { github } from '../../lib/github';
import { Spinner } from '../ui/Spinner';

export function Preview(props) {
  const file = props.file;
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [device, setDevice] = useState('mobile');
  const [full, setFull] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(function () {
    if (!file) return;
    let cancelled = false;
    setLoading(true); setError(null);
    (async function () {
      try {
        const r = await github.getFileText(file.repo.owner.login, file.repo.name, file.path, file.branch);
        if (!cancelled) setHtml(r.text);
      } catch (e) { if (!cancelled) setError(e.message); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return function () { cancelled = true; };
  }, [file, reloadKey]);

  const srcDoc = useMemo(function () {
    if (!file) return '';
    const parts = file.path.split('/');
    parts.pop();
    const dir = parts.join('/');
    const base = 'https://raw.githubusercontent.com/' + file.repo.owner.login + '/' + file.repo.name + '/' + file.branch + '/' + (dir ? dir + '/' : '');
    return html.replace(/(src|href)=("|')([^"']+)("|')/g, function (match, attr, q1, url, q2) {
      if (/^(https?:|data:|#|mailto:)/.test(url)) return match;
      const clean = url.replace(/^\.?\//, '');
      return attr + '=' + q1 + base + clean + q2;
    });
  }, [html, file]);

  if (!file) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center">
        <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mx-auto mb-4 text-electric"><Monitor size={28} /></div>
        <h3 className="font-semibold text-slate-100">Seleciona um ficheiro HTML</h3>
        <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto">Abre um ficheiro HTML em Repos para ver o preview.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-slate-100 truncate">{file.name}</div>
          <div className="text-[11px] text-slate-500 truncate">{file.path}</div>
        </div>
        <button onClick={function () { setDevice('mobile'); }} className={'p-2 rounded-lg ' + (device === 'mobile' ? 'bg-electric text-white' : 'glass')}><Smartphone size={14} /></button>
        <button onClick={function () { setDevice('desktop'); }} className={'p-2 rounded-lg ' + (device === 'desktop' ? 'bg-electric text-white' : 'glass')}><Monitor size={14} /></button>
        <button onClick={function () { setReloadKey(reloadKey + 1); }} className="p-2 rounded-lg glass"><RefreshCw size={14} /></button>
        <button onClick={function () { setFull(true); }} className="p-2 rounded-lg glass"><Maximize2 size={14} /></button>
      </div>
      {loading ? <div className="flex justify-center py-12"><Spinner size={26} /></div> :
        error ? <div className="glass rounded-xl p-4 text-red-400 text-sm flex items-center gap-2"><AlertCircle size={14} /><span>{error}</span></div> :
        <div className="glass rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 210px)' }}>
          <div className="h-full mx-auto bg-white" style={{ width: device === 'mobile' ? '380px' : '100%', maxWidth: '100%' }}>
            <iframe key={reloadKey} title="preview" srcDoc={srcDoc} sandbox="allow-scripts allow-same-origin" className="w-full h-full border-0" />
          </div>
        </div>}
      {full ? (
        <div className="fixed inset-0 z-50 bg-black">
          <div className="absolute top-3 right-3 z-10">
            <button onClick={function () { setFull(false); }} className="p-2 rounded-lg glass-strong"><X size={16} /></button>
          </div>
          <iframe title="full-preview" srcDoc={srcDoc} sandbox="allow-scripts allow-same-origin" className="w-full h-full border-0" />
        </div>
      ) : null}
    </div>
  );
}
