import { FiClock, FiStar } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import type { Note } from '../../shared/types';
import './NoteCard.css';

export function NoteCard({ note, onPin }: { note: Note; onPin?: (note: Note) => void }) {
  return (
    <article className="note-card">
      <button
        className={`pin ${note.isPinned ? 'active' : ''}`}
        aria-label="Toggle pin"
        onClick={() => onPin?.(note)}
      >
        <FiStar />
      </button>
      <Link to={`/notes/${note.id}`}>
        <h3>{note.title}</h3>
        <p>{note.plainText || 'No content yet.'}</p>
        <div className="chips">
          {note.tags.slice(0, 3).map(({ tag }) => (
            <span key={tag.id}>#{tag.name}</span>
          ))}
        </div>
        <footer>
          <FiClock /> {new Date(note.updatedAt).toLocaleDateString()}{' '}
          {note.category && <b style={{ color: note.category.color }}>{note.category.name}</b>}
        </footer>
      </Link>
    </article>
  );
}
