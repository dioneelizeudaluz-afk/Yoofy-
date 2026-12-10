import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Save, Search, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { github } from '../../lib/github';
import { extToLanguage, fileExt } from '../../lib/utils';
import { highlight } from '../../lib/highlight';
import { Spinner } from '../ui/Spinner';
import { useToast } from '../ui/Toast';

export function CodeEditor(props) {
  const file = props.file;
  const [text, setText] = useState('');
  const [sha, setSha] = useState(file.sha);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [commitMsg, setCommitMsg] = useState('');
  const [showCommit, setShowCommit] = useState(false);
  const taRef = useRef(null);
  const preRef = useRef(null);
  const gutterRef = useRef(null);
  const toast = useToast();

  const lang = useMemo(function () { return extToLanguage(fileExt(file.name)); }, [file.name]);
  const highlighted = useMemo(function () { return highlight(text, lang); }, [text, lang]);
  const lineCount = useMemo(function () { return Math.max(1, text.split('\n').length); }, [text]);

  useEffect(function () {
    let cancelled = false;
    (async function () {
      try {
        const r = await github.getFileText(file.repo.owner.login, file.repo.name, file.path, file.branch);
        if (!cancelled) { setText(r.text); setSha(r.sha); }
      } catch (e) { toast.push('error', e.message); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return function () { cancelled = true; };
  }, [file.path]);

  function syncScroll() {
    if (!taRef.current) return;
    if (preRef.current) { preRef.current.scrollTop = taRef.current.scrollTop; preRef.current.scrollLeft = taRef.current.scrollLeft; }
    if (gutterRef.current) gutterRef.current.scrollTop = taRef.current.scrollTop;
  }

  function onKeyDown(e) {
    const ta = e.target;
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart, end = ta.selectionEnd;
      setText(text.substring(0, start) + '  ' + text.substring(end));
      setDirty(true);
      requestAnimationFrame(function () { ta.selectionStart = ta.selectionEnd = start + 2; });
    }
    if (e.key === 'Enter') {
      const start = ta.selectionStart;
      const before = text.substring(0, start);
      const lastLine = before.split('\n').pop() || '';
      const indentMatch = lastLine.match(/^\s*/);
      const indent = indentMatch ? indentMatch[0] : '';
      const extra = /[{\[(]$/.test(lastLine.trim()) ? '  ' : '';
      if (indent || extra) {
        e.preventDefault();
        const ins = '\n' + indent + extra;
        setText(text.substring(0, start) + ins + text.substring(ta.selectionEnd));
        setDirty(true);
        requestAnimationFrame(function () { ta.selectionStart = ta.selectionEnd = start + ins.length; });
      }
    }
  }

  function replaceAll() {
    if (!searchTerm) return;
    setText(text.split(searchTerm).join(replaceTerm));
    setDirty(true); setShowSearch(false);
  }

  async function save() {
    const msg = commitMsg.trim() || ('Atualizar ' + file.path);
    setSaving(true);
    try {
      await github.updateFile(file.repo.owner.login, file.repo.name, file.path, text, msg, file.branch, sha);
      toast.push('success', 'Commit efetuado');
      setDirty(false); setShowCommit(false); setCommitMsg('');
      const meta = await github.getFileMeta(file.repo.owner.login, file.repo.name, file.path, file.branch);
      setSha(meta.sha);
    } catch (e) { toast.push('error', e.message); } finally { setSaving(false); }
  }

  function tryClose() {
    if (dirty) {
      const ok = window.confirm('Tens alteracoes nao guardadas. Sair mesmo assim?');
      if (!ok) return;
    }
    props.onClose();
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size={28} /></div>;

  return (
    <div className="max-w-3xl mx-auto px-3 py-3 space-y-2">
      <div className="flex items-center gap-2">
        <button onClick={tryClose} className="p-2 rounded-lg glass hover:bg-white/5"><ChevronLeft size={16} /></button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-slate-100 truncate flex items-center gap-1.5">
            <span>{file.name}</span>
            {dirty ? <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> : null}
          </div>
          <div className="text-[11px] text-slate-500 truncate">{file.repo.name}/{file.path}</div>
        </div>
        <button onClick={function () { setShowSearch(!showSearch); }} className="p-2 rounded-lg glass hover:bg-white/5"><Search size={14} /></button>
        <button onClick={function () { setShowCommit(true); }} disabled={!dirty || saving}
          className="px-3 h-9 rounded-lg bg-electric hover:bg-electric-deep text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40">
          <Save size={13} /><span>Commit</span>
        </button>
      </div>
      {showSearch ? (
        <div className="glass rounded-lg p-2 flex gap-2">
          <input value={searchTerm} onChange={function (e) { setSearchTerm(e.target.value); }} placeholder="Procurar"
            className="flex-1 h-8 px-2 rounded bg-navy-900/60 border border-electric/20 outline-none text-xs text-slate-100" />
          <input value={replaceTerm} onChange={function (e) { setReplaceTerm(e.target.value); }} placeholder="Substituir"
            className="flex-1 h-8 px-2 rounded bg-navy-900/60 border border-electric/20 outline-none text-xs text-slate-100" />
          <button onClick={replaceAll} className="h-8 px-2 rounded bg-electric text-white text-xs">Aplicar</button>
          <button onClick={function () { setShowSearch(false); }} className="h-8 w-8 rounded glass flex items-center justify-center"><X size={12} /></button>
        </div>
      ) : null}
      <div className="glass rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 210px)' }}>
        <div className="code-wrap h-full">
          <div ref={gutterRef} className="code-gutter">
            {Array.from({ length: lineCount }).map(function (_, i) { return <div key={i}>{i + 1}</div>; })}
          </div>
          <div className="code-area">
            <pre ref={preRef} dangerouslySetInnerHTML={{ __html: highlighted + '\n' }} />
            <textarea ref={taRef} value={text} onChange={function (e) { setText(e.target.value); setDirty(true); }}
              onScroll={syncScroll} onKeyDown={onKeyDown} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" />
          </div>
        </div>
      </div>
      {showCommit ? (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm fade-in" onClick={function () { if (!saving) setShowCommit(false); }}>
          <div className="w-full max-w-md glass-strong rounded-t-2xl sm:rounded-2xl p-5 safe-bottom" onClick={function (e) { e.stopPropagation(); }}>
            <h3 className="font-semibold text-slate-100 mb-3">Commit de alteracoes</h3>
            <div className="text-xs text-slate-400 mb-3 flex items-center gap-1.5"><AlertCircle size={12} className="text-amber-400" /><span>1 ficheiro modificado</span></div>
            <input value={commitMsg} onChange={function (e) { setCommitMsg(e.target.value); }} placeholder="Mensagem do commit" autoFocus
              className="w-full h-11 px-3 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none text-sm text-slate-100" />
            <div className="flex gap-2 mt-3">
              <button onClick={function () { setShowCommit(false); }} disabled={saving} className="flex-1 h-11 rounded-lg glass text-slate-300 disabled:opacity-50">Cancelar</button>
              <button onClick={save} disabled={saving}
                className="flex-1 h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <><Spinner size={14} /><span>A enviar</span></> : <><CheckCircle2 size={14} /><span>Confirmar</span></>}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
