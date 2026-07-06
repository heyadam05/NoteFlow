import './States.css';

export function Loading() {
  return <div className="state loading">Loading…</div>;
}
export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="state error">
      <strong>Something went wrong</strong>
      <p>{message}</p>
      {retry && <button onClick={retry}>Try again</button>}
    </div>
  );
}
export function Empty({ title, message }: { title: string; message: string }) {
  return (
    <div className="state empty">
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  );
}
