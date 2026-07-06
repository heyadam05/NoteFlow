import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { NoteCard } from './NoteCard';
import type { Note } from '../../shared/types';

const note: Note = {
  id: 'note-1',
  title: 'React Hooks',
  plainText: 'Learn state and effects.',
  content: { type: 'doc' },
  isPinned: true,
  deletedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  category: { id: 'cat-1', name: 'Programming', color: '#8b5cf6' },
  tags: [{ tag: { id: 'tag-1', name: 'react' } }],
};

describe('NoteCard', () => {
  it('renders note metadata and links to detail', () => {
    render(
      <MemoryRouter>
        <NoteCard note={note} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'React Hooks' })).toBeInTheDocument();
    expect(screen.getByText('#react')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/notes/note-1');
  });
});
