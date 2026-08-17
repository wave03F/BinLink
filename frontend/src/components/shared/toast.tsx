'use client';

import { create } from 'zustand';
import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/**
 * Helper to show a toast from anywhere.
 */
export const toast = {
  success: (title: string, description?: string) =>
    useToastStore.getState().addToast({ variant: 'success', title, description }),
  error: (title: string, description?: string) =>
    useToastStore.getState().addToast({ variant: 'error', title, description }),
  info: (title: string, description?: string) =>
    useToastStore.getState().addToast({ variant: 'info', title, description }),
};

/**
 * Renders toasts. Place in root layout.
 */
export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => removeToast(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast: t, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
    error: <AlertTriangle className="h-4 w-4 text-red-500" />,
    info: <Info className="h-4 w-4 text-blue-500" />,
  };

  const bgMap = {
    success: 'border-emerald-100',
    error: 'border-red-100',
    info: 'border-blue-100',
  };

  return (
    <div className={`pointer-events-auto flex items-start gap-3 rounded-lg border bg-white p-4 shadow-lg animate-in slide-in-from-right duration-200 ${bgMap[t.variant]}`}>
      <div className="flex-shrink-0 mt-0.5">{iconMap[t.variant]}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900">{t.title}</p>
        {t.description && <p className="mt-0.5 text-xs text-gray-500">{t.description}</p>}
      </div>
      <button onClick={onDismiss} className="flex-shrink-0 rounded p-0.5 text-gray-400 hover:text-gray-600">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
