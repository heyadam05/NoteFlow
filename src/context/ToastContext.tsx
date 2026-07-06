import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import './ToastContext.css';

const ToastContext = createContext<(message: string) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const show = useMemo(
    () => (next: string) => {
      setMessage(next);
      window.setTimeout(() => setMessage(''), 3000);
    },
    [],
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      {message && <div className="toast">{message}</div>}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
