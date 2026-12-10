import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal(props) {
  useEffect(function () {
    if (props.open) document.body.style.overflow = 'hidden';
    return function () { document.body.style.overflow = ''; };
  }, [props.open]);
  if (!props.open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm fade-in" onClick={props.onClose}>
      <div className="w-full max-w-md glass-strong rounded-t-2xl sm:rounded-2xl p-5 safe-bottom" onClick={function (e) { e.stopPropagation(); }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-100">{props.title}</h3>
          <button onClick={props.onClose} className="p-1 hover:bg-white/5 rounded"><X size={18} /></button>
        </div>
        {props.children}
      </div>
    </div>
  );
}
