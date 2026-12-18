import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ToastCtx = createContext(null);

let _id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((message, type = 'success', duration = 3000) => {
    const id = ++_id;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), duration);
  }, []);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  return (
    <ToastCtx.Provider value={{ add }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rise flex items-center gap-3 rounded-xl border px-4 py-3 text-[13.5px] font-semibold shadow-xl backdrop-blur ${
              t.type === 'success' ? 'border-teal/30 bg-panel text-teal' :
              t.type === 'error'   ? 'border-rose2/30 bg-panel text-rose2' :
              t.type === 'info'    ? 'border-brand/30 bg-panel text-indigo-300' :
                                     'border-amber2/30 bg-panel text-amber2'
            }`}
          >
            <span className="text-[16px]">
              {t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : t.type === 'info' ? 'ℹ' : '⚠'}
            </span>
            <span className="max-w-[280px]">{t.message}</span>
            <button onClick={() => remove(t.id)} className="ml-1 opacity-60 hover:opacity-100">✕</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be inside <ToastProvider>');
  return ctx.add;
}
