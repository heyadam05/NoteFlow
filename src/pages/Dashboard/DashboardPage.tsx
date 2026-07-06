import { useMemo } from 'react';
import { FiPlus } from 'react-icons/fi';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { NoteCard } from '../../components/notes/NoteCard';
import { Empty, ErrorState, Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../hooks/useApiData';
import { api } from '../../lib/api';
import type { Note } from '../../shared/types';
import './DashboardPage.css';

export function DashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const scope =
    location.pathname === '/pinned' ? 'pinned' : location.pathname === '/recent' ? 'recent' : 'all';
  const query = new URLSearchParams({ scope });
  if (params.get('search')) query.set('search', params.get('search')!);
  if (params.get('category')) query.set('categoryId', params.get('category')!);
  if (params.get('tag')) query.set('tagId', params.get('tag')!);
  const { data, loading, error, reload } = useApiData<{ notes: Note[] }>(`/notes?${query}`, {
    notes: [],
  });
  const toast = useToast();
  const pinned = useMemo(
    () => (scope === 'all' ? data.notes.filter((note) => note.isPinned) : []),
    [data.notes, scope],
  );
  const all = scope === 'all' ? data.notes.filter((note) => !note.isPinned) : data.notes;
  const pin = async (note: Note) => {
    await api(`/notes/${note.id}/pin`, { method: 'PATCH' });
    toast(note.isPinned ? 'Note unpinned.' : 'Note pinned.');
    void reload();
  };
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  const title =
    scope === 'pinned' ? 'Pinned Notes' : scope === 'recent' ? 'Recent Notes' : 'All Notes';
  return (
    <main className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your workspace</p>
          <h1>{title}</h1>
        </div>
        {scope === 'all' ? (
          <button className="primary-button" onClick={() => navigate('/notes/new')}>
            <FiPlus /> New Note
          </button>
        ) : (
          <span>{data.notes.length} notes</span>
        )}
      </div>
      {pinned.length > 0 && (
        <section>
          <h2>Pinned</h2>
          <div className="notes-grid">
            {pinned.map((note) => (
              <NoteCard key={note.id} note={note} onPin={pin} />
            ))}
          </div>
        </section>
      )}
      <section>
        {scope === 'all' && pinned.length > 0 && <h2>All Notes</h2>}
        {all.length ? (
          <div className="notes-grid">
            {all.map((note) => (
              <NoteCard key={note.id} note={note} onPin={pin} />
            ))}
          </div>
        ) : (
          <Empty title="No notes here yet" message="Create a note or change your filters." />
        )}
      </section>
    </main>
  );
}
