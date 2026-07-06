import { FiEdit2, FiFolder, FiHash, FiPlus, FiTrash2 } from 'react-icons/fi';
import { Empty, ErrorState, Loading } from '../../components/ui/States';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../hooks/useApiData';
import { api, json } from '../../lib/api';
import type { Category, Tag } from '../../shared/types';
import './EntityPage.css';

export function EntityPage({ type }: { type: 'categories' | 'tags' }) {
  const singular = type === 'categories' ? 'category' : 'tag';
  const { data, loading, error, reload } = useApiData<Record<string, Array<Category | Tag>>>(
    `/${type}`,
    { [type]: [] },
  );
  const toast = useToast();
  const submit = async (target: Category | Tag | null) => {
    const current = target?.name || '';
    const name = window.prompt(`${target ? 'Rename' : 'New'} ${singular}`, current)?.trim();
    if (!name) return;
    await api(`/${type}${target ? `/${target.id}` : ''}`, {
      method: target ? 'PUT' : 'POST',
      ...json({
        name,
        ...(type === 'categories'
          ? { color: (target as Category | null)?.color || '#8b5cf6' }
          : {}),
      }),
    });
    toast(`${singular[0].toUpperCase() + singular.slice(1)} saved.`);
    void reload();
  };
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  const rows = data[type] ?? [];
  return (
    <main className="page narrow-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Organize your workspace</p>
          <h1>{type === 'categories' ? 'Categories' : 'Tags'}</h1>
        </div>
        <button className="primary-button" onClick={() => void submit(null)}>
          <FiPlus /> New {singular}
        </button>
      </div>
      {rows.length ? (
        <div className="entity-list">
          {rows.map((row) => (
            <article key={row.id}>
              <span
                className="entity-icon"
                style={type === 'categories' ? { color: (row as Category).color } : undefined}
              >
                {type === 'categories' ? <FiFolder /> : <FiHash />}
              </span>
              <div>
                <strong>{row.name}</strong>
                <small>{row._count?.notes || 0} notes</small>
              </div>
              <button
                className="icon-button"
                aria-label={`Edit ${row.name}`}
                onClick={() => void submit(row)}
              >
                <FiEdit2 />
              </button>
              <button
                className="icon-button danger"
                aria-label={`Delete ${row.name}`}
                onClick={async () => {
                  if (!window.confirm(`Delete ${row.name}? Notes will be kept.`)) return;
                  await api(`/${type}/${row.id}`, { method: 'DELETE' });
                  toast(`${singular} deleted.`);
                  void reload();
                }}
              >
                <FiTrash2 />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty title={`No ${type} yet`} message={`Create your first ${singular}.`} />
      )}
    </main>
  );
}
