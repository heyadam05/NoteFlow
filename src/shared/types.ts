export type Theme = 'dark' | 'light';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Settings {
  theme: Theme;
  accentColor: string;
  autoSave: boolean;
  confirmBeforeDelete: boolean;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  _count?: { notes: number };
}

export interface Tag {
  id: string;
  name: string;
  _count?: { notes: number };
}

export interface EditorNode {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: EditorNode[];
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  text?: string;
}

export interface EditorDocument {
  type: 'doc';
  content?: EditorNode[];
}

export interface Note {
  id: string;
  title: string;
  content: EditorDocument;
  plainText: string;
  isPinned: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: Category | null;
  tags: Array<{ tag: Tag }>;
}

export interface ApiErrorShape {
  error: { code: string; message: string; details?: unknown };
}
