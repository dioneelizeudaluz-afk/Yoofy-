import { useState } from 'react';
import { Eye, EyeOff, Github, AlertCircle, KeyRound } from 'lucide-react';
import { useGitHub } from '../../context/GitHubContext';
import { Spinner } from '../ui/Spinner';

export function ConnectScreen() {
  const gh = useGitHub();
  const [token, setToken] = useState('');
  const [show, setShow] = useState(false);

  function submit(e) {
    e.preventDefault();
    if (!token.trim()) return;
    gh.connect(token);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-24 w-72 h-72 rounded-full bg-electric/20 blur-[100px]" />
        <div className="absolute bottom-0 -right-24 w-72 h-72 rounded-full bg-electric-deep/20 blur-[100px]" />
      </div>
      <div className="relative w-full max-w-sm">
        <div className="flex flex-col items-center mb-8 fade-in">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-electric to-electric-deep flex items-center justify-center shadow-glow mb-4">
            <svg width="36" height="36" viewBox="0 0 100 100">
              <path d="M30 30 L50 55 L70 30 M50 55 L50 78" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Yoofy</h1>
          <p className="text-sm text-slate-400 mt-1 text-center">O teu workspace GitHub mobile</p>
        </div>
        <form onSubmit={submit} className="glass rounded-2xl p-5 space-y-4 fade-in">
          <div>
            <label className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
              <KeyRound size={13} /> GitHub Personal Access Token
            </label>
            <div className="relative">
              <input type={show ? 'text' : 'password'} value={token} onChange={function (e) { setToken(e.target.value); }}
                placeholder="ghp_..." autoComplete="off" spellCheck={false}
                className="w-full h-12 pl-3 pr-11 rounded-lg bg-navy-900/60 border border-electric/20 focus:border-electric outline-none font-mono text-sm text-slate-100 placeholder:text-slate-600" />
              <button type="button" onClick={function () { setShow(!show); }}
                className="absolute right-1 top-1 bottom-1 w-10 flex items-center justify-center text-slate-400 hover:text-electric"
                aria-label="Mostrar token">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              Scopes: <span className="text-electric">repo</span> + <span className="text-electric">delete_repo</span>. O token fica apenas em memoria.
            </p>
          </div>
          {gh.error ? (
            <div className="flex items-start gap-2 text-sm text-red-400 bg-red-500/10 rounded-lg p-2.5">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{gh.error}</span>
            </div>
          ) : null}
          <button type="submit" disabled={gh.connecting || !token.trim()}
            className="w-full h-12 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium inline-flex items-center justify-center gap-2 shadow-glow-sm disabled:opacity-50 transition-all">
            {gh.connecting ? <><Spinner size={16} /><span>A conectar</span></> : <><Github size={18} /><span>Conectar GitHub</span></>}
          </button>
        </form>
        <p className="text-[11px] text-slate-500 text-center mt-6 leading-relaxed">
          Cria um token em GitHub, Settings, Developer settings, Personal access tokens.
        </p>
      </div>
    </div>
  );
}
