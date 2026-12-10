export function TopBar(props) {
  return (
    <header className="sticky top-0 z-30 glass-strong border-b border-electric/10">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-electric to-electric-deep flex items-center justify-center shadow-glow-sm">
          <svg width="20" height="20" viewBox="0 0 100 100" className="text-white">
            <path d="M30 30 L50 55 L70 30 M50 55 L50 78" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-100 tracking-tight">Yoofy</div>
          {props.subtitle ? <div className="text-xs text-slate-400 truncate">{props.subtitle}</div> : null}
        </div>
        {props.right ? props.right : null}
      </div>
    </header>
  );
}
