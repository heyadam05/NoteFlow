import { useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiSave, FiTrash2 } from 'react-icons/fi';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RichEditor } from '../../components/ui/RichEditor';
import { Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { api, json } from '../../lib/api';
import type { Category, EditorDocument, Note, Settings, Tag } from '../../shared/types';
import './NoteEditorPage.css';

const emptyDoc: EditorDocument = { type: 'doc', content: [{ type: 'paragraph' }] };

export function NoteEditorPage() {
  const { id } = useParams();
  const edit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(edit);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState(emptyDoc);
  const [plainText, setPlainText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [pinned, setPinned] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [autoSave, setAutoSave] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(true);
  const [dirty, setDirty] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    Promise.all([
      api<{ categories: Category[] }>('/categories'),
      api<{ tags: Tag[] }>('/tags'),
      api<{ settings: Settings }>('/settings'),
      edit ? api<{ note: Note }>(`/notes/${id}`) : Promise.resolve(null),
    ])
      .then(([categoryData, tagData, settingsData, noteData]) => {
        setCategories(categoryData.categories);
        setTags(tagData.tags);
        setAutoSave(settingsData.settings.autoSave);
        setConfirmDelete(settingsData.settings.confirmBeforeDelete);
        if (noteData) {
          const note = noteData.note;
          setTitle(note.title);
          setContent(note.content);
          setPlainText(note.plainText);
          setCategoryId(note.category?.id || '');
          setTagIds(note.tags.map(({ tag }) => tag.id));
          setPinned(note.isPinned);
        }
        setLoading(false);
        window.setTimeout(() => {
          first.current = false;
        }, 0);
      })
      .catch((error: Error) => {
        toast(error.message);
        navigate('/');
      });
  }, [edit, id, navigate, toast]);
  const payload = {
    title: title.trim() || 'Untitled note',
    content,
    plainText,
    categoryId: categoryId || null,
    tagIds,
    isPinned: pinned,
  };
  const save = async (silent = false) => {
    const result = await api<{ note: Note }>(edit ? `/notes/${id}` : '/notes', {
      method: edit ? 'PUT' : 'POST',
      ...json(payload),
    });
    setDirty(false);
    if (!silent) toast('Note saved.');
    if (!edit) navigate(`/notes/${result.note.id}/edit`, { replace: true });
  };
  useEffect(() => {
    if (first.current || !edit || !autoSave || !dirty) return;
    const timer = window.setTimeout(
      () => void save(true).catch((error: Error) => toast(error.message)),
      900,
    );
    return () => window.clearTimeout(timer);
    // save reads the latest editor state; re-running solely because its identity changed would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, categoryId, tagIds, pinned, dirty, edit, autoSave]);
  if (loading) return <Loading />;
  return (
    <main className="page editor-page">
      <div className="editor-heading">
        <Link to={edit ? `/notes/${id}` : '/'}>
          <FiArrowLeft /> Back to notes
        </Link>
        <button
          className="primary-button"
          onClick={() => void save().catch((error: Error) => toast(error.message))}
        >
          <FiSave /> Save Note
        </button>
      </div>
      <div className="form-grid">
        <label>
          Title
          <input
            value={title}
            maxLength={160}
            onChange={(event) => {
              setTitle(event.target.value);
              setDirty(true);
            }}
            placeholder="Note title"
          />
        </label>
        <label>
          Category
          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setDirty(true);
            }}
          >
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="tags-label">
        Tags
        <div className="tag-picker">
          {tags.map((tag) => (
            <button
              key={tag.id}
              className={tagIds.includes(tag.id) ? 'selected' : ''}
              onClick={() => {
                setTagIds((current) =>
                  current.includes(tag.id)
                    ? current.filter((value) => value !== tag.id)
                    : [...current, tag.id],
                );
                setDirty(true);
              }}
            >
              #{tag.name}
            </button>
          ))}
        </div>
      </label>
      <RichEditor
        value={content}
        onChange={(next, text) => {
          setContent(next);
          setPlainText(text);
          setDirty(true);
        }}
      />
      <footer className="editor-footer">
        <span>
          {autoSave && edit ? (dirty ? 'Saving changes…' : 'All changes saved') : 'Manual save'}
        </span>
        {edit && (
          <button
            className="danger-button"
            onClick={async () => {
              if (confirmDelete && !window.confirm('Move this note to trash?')) return;
              await api(`/notes/${id}`, { method: 'DELETE' });
              toast('Note moved to trash.');
              navigate('/');
            }}
          >
            <FiTrash2 /> Move to trash
          </button>
        )}
      </footer>
    </main>
  );
}
