import { useState } from 'react';
import { GitHubProvider, useGitHub } from './context/GitHubContext';
import { ToastProvider } from './components/ui/Toast';
import { ConnectScreen } from './components/connect/ConnectScreen';
import { TopBar } from './components/layout/TopBar';
import { BottomNav } from './components/layout/BottomNav';
import { Dashboard } from './components/dashboard/Dashboard';
import { Repositories } from './components/repos/Repositories';
import { RepoBrowser } from './components/repos/RepoBrowser';
import { CodeEditor } from './components/editor/CodeEditor';
import { Uploads } from './components/uploads/Uploads';
import { History } from './components/history/History';
import { Settings } from './components/settings/Settings';
import { Preview } from './components/preview/Preview';
import { VercelScreen } from './components/vercel/VercelScreen';
import { ApplyScreen } from './components/apply/ApplyScreen';
import { AlertCircle } from 'lucide-react';

export default function App() {
  return (
    <ToastProvider>
      <GitHubProvider>
        <Shell />
      </GitHubProvider>
    </ToastProvider>
  );
}

function Shell() {
  const gh = useGitHub();
  const [tab, setTab] = useState('dashboard');
  const [activeRepo, setActiveRepo] = useState(null);
  const [browsingRepo, setBrowsingRepo] = useState(null);
  const [openFile, setOpenFile] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);

  if (!gh.user) return <ConnectScreen />;

  function handleOpenRepo(repo) { setActiveRepo(repo); setBrowsingRepo(repo); setTab('repos'); }
  function handleOpenFile(file) { setOpenFile(file); if (/\.html?$/.test(file.name)) setPreviewFile(file); }

  function renderContent() {
    if (openFile) return <CodeEditor file={openFile} onClose={function () { setOpenFile(null); }} />;
    if (tab === 'dashboard') return <Dashboard onOpenRepo={handleOpenRepo} />;
    if (tab === 'repos') {
      if (browsingRepo) return <RepoBrowser repo={browsingRepo} onOpenFile={handleOpenFile} onClose={function () { setBrowsingRepo(null); }} />;
      return <Repositories onOpenRepo={handleOpenRepo} />;
    }
    if (tab === 'editor') return <EmptyEditor onBack={function () { setTab('repos'); }} />;
    if (tab === 'apply') return <ApplyScreen />;
    if (tab === 'uploads') return <Uploads repo={activeRepo} />;
    if (tab === 'vercel') return <VercelScreen />;
    if (tab === 'history') return <History repo={activeRepo} />;
    if (tab === 'settings') return <Settings />;
    return null;
  }

  const subtitleMap = {
    dashboard: 'Dashboard',
    repos: browsingRepo ? browsingRepo.name : 'Repositorios',
    editor: 'Editor',
    apply: 'Aplicar JSON',
    uploads: activeRepo ? activeRepo.name : 'Uploads',
    vercel: 'Vercel',
    history: activeRepo ? activeRepo.name : 'Historico',
    settings: 'Definicoes'
  };

  function onTabChange(t) { setOpenFile(null); setBrowsingRepo(null); setTab(t); }

  return (
    <div className="min-h-screen pb-20">
      <TopBar subtitle={subtitleMap[tab]} />
      <main key={tab} className="fade-in">{renderContent()}</main>
      {!openFile ? <BottomNav active={tab} onChange={onTabChange} /> : null}
      {previewFile ? (
        <div className="fixed inset-0 z-40 bg-navy-900/95 backdrop-blur-md overflow-y-auto">
          <div className="pt-3"><Preview file={previewFile} /></div>
          <button onClick={function () { setPreviewFile(null); }}
            className="fixed top-3 right-3 z-50 px-3 h-9 rounded-lg bg-electric text-white text-xs font-medium shadow-glow-sm">
            Fechar preview
          </button>
        </div>
      ) : null}
    </div>
  );
}

function EmptyEditor(props) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 text-center">
      <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mx-auto mb-4 text-electric"><AlertCircle size={28} /></div>
      <h3 className="font-semibold text-slate-100">Nenhum ficheiro aberto</h3>
      <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto mb-5">Abre um repositorio, navega ate um ficheiro e clica para editar.</p>
      <button onClick={props.onBack} className="px-5 h-11 rounded-lg bg-electric hover:bg-electric-deep text-white font-medium">Ir para repositorios</button>
    </div>
  );
}
