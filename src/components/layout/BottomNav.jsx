import { Home, FolderGit2, Code2, FileCode2, Upload, Rocket, History, Settings } from 'lucide-react';

const items = [
  { key: 'dashboard', label: 'Home', icon: Home },
  { key: 'repos', label: 'Repos', icon: FolderGit2 },
  { key: 'editor', label: 'Editor', icon: Code2 },
  { key: 'apply', label: 'Aplicar', icon: FileCode2 },
  { key: 'uploads', label: 'Upload', icon: Upload },
  { key: 'vercel', label: 'Vercel', icon: Rocket },
  { key: 'history', label: 'History', icon: History },
  { key: 'settings', label: 'Settings', icon: Settings }
];

export function BottomNav(props) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 glass-strong border-t border-electric/15 safe-bottom">
      <div className="flex justify-around max-w-2xl mx-auto">
        {items.map(function (item) {
          const Icon = item.icon;
          const on = props.active === item.key;
          return (
            <button key={item.key} onClick={function () { props.onChange(item.key); }}
              className={'flex-1 flex flex-col items-center gap-0.5 py-2 transition-colors ' + (on ? 'text-electric' : 'text-slate-500')}>
              <Icon size={15} strokeWidth={on ? 2.4 : 2} />
              <span className="text-[7px] font-medium leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
