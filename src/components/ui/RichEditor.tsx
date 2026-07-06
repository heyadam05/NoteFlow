import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import type { JSONContent } from '@tiptap/core';
import { useEffect } from 'react';
import type { EditorDocument } from '../../shared/types';
import './RichEditor.css';

export function RichEditor({
  value,
  onChange,
}: {
  value: EditorDocument;
  onChange: (json: EditorDocument, text: string) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: 'Start writing your note...' }),
    ],
    content: value as JSONContent,
    onUpdate: ({ editor: current }) =>
      onChange(current.getJSON() as EditorDocument, current.getText()),
  });
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value))
      editor.commands.setContent(value as JSONContent);
  }, [editor, value]);
  if (!editor) return <div className="loading">Loading editor…</div>;
  const addLink = () => {
    const href = window.prompt('Link URL');
    if (href) editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  };
  return (
    <div className="editor">
      <div className="editor-toolbar">
        <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>H1</button>
        <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button>
        <button
          className={editor.isActive('bold') ? 'active' : ''}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <b>B</b>
        </button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()}>
          <i>I</i>
        </button>
        <button onClick={() => editor.chain().focus().toggleBulletList().run()}>• List</button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()}>1. List</button>
        <button onClick={() => editor.chain().focus().toggleCodeBlock().run()}>&lt;/&gt;</button>
        <button onClick={addLink}>Link</button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
