interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div className="toast-region" aria-live="polite" role="status">
      {message ? <div className="toast">{message}</div> : null}
    </div>
  );
}
