import { FiRotateCcw, FiTrash2 } from 'react-icons/fi';
import { Empty, ErrorState, Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../hooks/useApiData';
import { api } from '../../lib/api';
import type { Note } from '../../shared/types';
import './TrashPage.css';

export function TrashPage() {
  const { data, loading, error, reload } = useApiData<{ notes: Note[] }>('/notes?scope=trash', {
    notes: [],
  });
  const toast = useToast();
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  return (
    <main className="page narrow-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Deleted notes remain here until you remove them</p>
          <h1>Trash</h1>
        </div>
        {data.notes.length > 0 && (
          <button
            className="danger-button"
            onClick={async () => {
              if (!window.confirm('Permanently delete every note in trash?')) return;
              await api('/trash', { method: 'DELETE' });
              toast('Trash emptied.');
              void reload();
            }}
          >
            <FiTrash2 /> Empty Trash
          </button>
        )}
      </div>
      {data.notes.length ? (
        <div className="trash-list">
          {data.notes.map((note) => (
            <article key={note.id}>
              <div>
                <strong>{note.title}</strong>
                <small>Deleted {new Date(note.deletedAt!).toLocaleDateString()}</small>
              </div>
              <button
                className="secondary-button"
                onClick={async () => {
                  await api(`/notes/${note.id}/restore`, { method: 'POST' });
                  toast('Note restored.');
                  void reload();
                }}
              >
                <FiRotateCcw /> Restore
              </button>
              <button
                className="icon-button danger"
                onClick={async () => {
                  if (!window.confirm('Permanently delete this note?')) return;
                  await api(`/notes/${note.id}?permanent=true`, { method: 'DELETE' });
                  void reload();
                }}
              >
                <FiTrash2 />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty title="Trash is empty" message="Deleted notes will appear here." />
      )}
    </main>
  );
}
