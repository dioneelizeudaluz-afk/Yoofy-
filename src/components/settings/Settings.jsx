import { LogOut, Info, Shield } from 'lucide-react';
import { useGitHub } from '../../context/GitHubContext';

export function Settings() {
  const gh = useGitHub();
  return (
    <div className="max-w-2xl mx-auto px-4 py-5 space-y-4">
      <div className="glass rounded-xl p-4">
        <div className="flex items-center gap-3">
          <img src={gh.user.avatar_url} alt={gh.user.login} className="w-14 h-14 rounded-full ring-2 ring-electric/30" />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-slate-100 truncate">{gh.user.name || gh.user.login}</div>
            <div className="text-xs text-slate-500 truncate">@{gh.user.login}</div>
            <a href={gh.user.html_url} target="_blank" rel="noopener noreferrer" className="text-[11px] text-electric hover:underline">Ver perfil no GitHub</a>
          </div>
        </div>
      </div>
      <Section icon={<Shield size={16} />} title="Seguranca">
        <p className="text-xs text-slate-400 leading-relaxed">
          O token do GitHub e mantido apenas em memoria. Nao e escrito em localStorage, sessionStorage ou cookies. Ao fechar ou atualizar a pagina, a sessao termina.
        </p>
      </Section>
      <Section icon={<Info size={16} />} title="Sobre">
        <div className="text-xs text-slate-400 space-y-1">
          <div className="flex justify-between"><span>Versao</span><span className="text-slate-200">1.0.0</span></div>
          <div className="flex justify-between"><span>Plataforma</span><span className="text-slate-200">Yoofy</span></div>
          <div className="flex justify-between"><span>API</span><span className="text-slate-200">GitHub REST v3</span></div>
        </div>
      </Section>
      <button onClick={gh.disconnect}
        className="w-full h-12 rounded-lg bg-red-500/90 hover:bg-red-600 text-white font-medium inline-flex items-center justify-center gap-2">
        <LogOut size={16} /><span>Desconectar conta GitHub</span>
      </button>
    </div>
  );
}

function Section(props) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2 text-electric">
        {props.icon}<span className="text-sm font-medium text-slate-100">{props.title}</span>
      </div>
      {props.children}
    </div>
  );
}
