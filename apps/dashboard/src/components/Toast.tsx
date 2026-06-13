import { useToast } from '../hooks/useToast';

export function Toast() {
  const { toastMessage, toastVisible, toastHiding } = useToast();

  if (!toastVisible) return null;

  return (
    <div
      id="toast"
      className={toastHiding ? 'hiding' : ''}
      style={{ display: 'block' }}
    >
      <span id="toastMsg" className="text-sm text-slate-700 dark:text-slate-200 font-medium">
        {toastMessage}
      </span>
    </div>
  );
}
