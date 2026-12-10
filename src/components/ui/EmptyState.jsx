export function EmptyState(props) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-16 h-16 rounded-2xl glass flex items-center justify-center mb-4 text-electric">{props.icon}</div>
      <h3 className="font-semibold text-slate-100 mb-1">{props.title}</h3>
      {props.description ? <p className="text-sm text-slate-400 max-w-xs mb-4">{props.description}</p> : null}
      {props.action ? props.action : null}
    </div>
  );
}
