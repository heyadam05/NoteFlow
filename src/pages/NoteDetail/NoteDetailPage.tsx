import { FiArrowLeft, FiEdit2, FiStar, FiTrash2 } from 'react-icons/fi';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { generateHTML } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import { ErrorState, Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../hooks/useApiData';
import { api } from '../../lib/api';
import type { Note, Settings } from '../../shared/types';
import './NoteDetailPage.css';

export function NoteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useApiData<{ note: Note }>(
    `/notes/${id}`,
    {} as { note: Note },
  );
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  const { note } = data;
  const html = generateHTML(note.content as Parameters<typeof generateHTML>[0], [
    StarterKit,
    LinkExtension,
  ]);
  return (
    <main className="page note-detail">
      <Link className="back-link" to="/">
        <FiArrowLeft /> Back to notes
      </Link>
      <div className="detail-heading">
        <div>
          <h1>{note.title}</h1>
          <div className="chips">
            {note.tags.map(({ tag }) => (
              <span key={tag.id}>#{tag.name}</span>
            ))}
          </div>
        </div>
        {note.category && (
          <span style={{ color: note.category.color }}>● {note.category.name}</span>
        )}
      </div>
      <div className="detail-meta">
        <span>{note.isPinned && 'Pinned ⭐'}</span>
        <span>{new Date(note.updatedAt).toLocaleString()}</span>
      </div>
      <div className="detail-actions">
        <Link className="secondary-button" to={`/notes/${id}/edit`}>
          <FiEdit2 /> Edit
        </Link>
        <button
          className="secondary-button"
          onClick={async () => {
            await api(`/notes/${id}/pin`, { method: 'PATCH' });
            void reload();
          }}
        >
          <FiStar /> {note.isPinned ? 'Unpin' : 'Pin'}
        </button>
        <button
          className="danger-button"
          onClick={async () => {
            const { settings } = await api<{ settings: Settings }>('/settings');
            if (settings.confirmBeforeDelete && !window.confirm('Move this note to trash?')) return;
            await api(`/notes/${id}`, { method: 'DELETE' });
            toast('Note moved to trash.');
            navigate('/');
          }}
        >
          <FiTrash2 /> Delete
        </button>
      </div>
      <article className="prose" dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  );
}
