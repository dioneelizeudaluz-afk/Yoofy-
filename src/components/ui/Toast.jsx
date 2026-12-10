import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Info } from 'lucide-react';

const ToastCtx = createContext(null);

export function ToastProvider(props) {
  const [items, setItems] = useState([]);
  const push = useCallback(function (type, msg) {
    const id = Date.now() + Math.random();
    setItems(function (prev) { return prev.concat([{ id: id, type: type, msg: msg }]); });
    setTimeout(function () { setItems(function (prev) { return prev.filter(function (x) { return x.id !== id; }); }); }, 3600);
  }, []);
  return (
    <ToastCtx.Provider value={{ push: push }}>
      {props.children}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 pointer-events-none w-[92%] max-w-sm">
        {items.map(function (t) {
          return (
            <div key={t.id} className="glass-strong rounded-lg px-3 py-2.5 flex items-center gap-2 text-sm fade-in shadow-glow-sm pointer-events-auto">
              {t.type === 'success' ? <CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> : null}
              {t.type === 'error' ? <XCircle size={16} className="text-red-400 shrink-0" /> : null}
              {t.type === 'info' ? <Info size={16} className="text-electric shrink-0" /> : null}
              <span className="text-slate-200">{t.msg}</span>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() { return useContext(ToastCtx); }
