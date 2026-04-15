"use client";

/* eslint-disable react-refresh/only-export-components -- Provider + hook */
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

const ConfirmContext = createContext<null | ((msg: string) => Promise<boolean>)>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const resolveRef = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback((msg: string) => {
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
      setMessage(msg);
      setOpen(true);
    });
  }, []);

  const finish = useCallback((value: boolean) => {
    const fn = resolveRef.current;
    resolveRef.current = null;
    setOpen(false);
    setMessage("");
    if (fn) fn(value);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {open && (
        <div
          className="app-modal-backdrop"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="app-modal">
            <p id="confirm-dialog-title" className="app-modal-message">
              {message}
            </p>
            <div className="app-modal-actions">
              <button type="button" className="btn btn-light border" onClick={() => finish(false)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" onClick={() => finish(true)}>
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm debe usarse dentro de ConfirmProvider");
  }
  return ctx;
}
