import React from 'react';
import { useToastStore } from '../store/toastStore';
import './Toast.css';

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          className={`toast ${toast.type}`}
          onClick={() => removeToast(toast.id)}
          aria-label={`Dismiss: ${toast.message}`}
        >
          {toast.message}
        </button>
      ))}
    </div>
  );
}
