import { useContext } from 'react';
import { ToastContext, type ShowToast } from './ToastContext';

/** Krótki komunikat o udanej operacji, widoczny także po przejściu na inny widok. */
export function useToast(): ShowToast {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return showToast;
}
