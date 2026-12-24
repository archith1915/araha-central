import { useMemo, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, CheckSquare, Code, Heading1,
  Heading2, Highlighter, Italic, Link2, List, ListOrdered,
  Minus, Quote, Redo2, Strikethrough, Table2, Underline as UnderlineIcon,
  Undo2
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";

type NotesEditorProps = {
  content: JSONContent;
  editable: boolean;
  onChange?: (content: JSONContent) => void;
};

export function NotesEditor({ content, editable, onChange }: NotesEditorProps) {
  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: false,
      underline: false
    }),
    Underline,
    Highlight.configure({ multicolor: false }),
    Link.configure({ openOnClick: false, autolink: true }),
    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Placeholder.configure({ placeholder: "Start writing…" })
  ], []);

  const editor = useEditor({
    extensions,
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => onChange?.(current.getJSON())
  });

  if (!editor) return <div className="notes-editor-loading">Preparing editor…</div>;

  const run = (action: () => void) => {
    if (editable) action();
  };
  const button = (label: string, active: boolean, icon: ReactNode, action: () => void) => (
    <button
      key={label}
      type="button"
      className={`notes-format-button ${active ? "active" : ""}`}
      aria-label={label}
      title={label}
      disabled={!editable}
      onClick={() => run(action)}
    >
      {icon}
    </button>
  );

  return (
    <div className={`notes-editor-shell ${editable ? "is-editable" : "is-readonly"}`}>
      {editable && <div className="notes-editor-toolbar" role="toolbar" aria-label="Text formatting">
        {button("Bold", editor.isActive("bold"), <Bold size={16}/>, () => editor.chain().focus().toggleBold().run())}
        {button("Italic", editor.isActive("italic"), <Italic size={16}/>, () => editor.chain().focus().toggleItalic().run())}
        {button("Underline", editor.isActive("underline"), <UnderlineIcon size={16}/>, () => editor.chain().focus().toggleUnderline().run())}
        {button("Strikethrough", editor.isActive("strike"), <Strikethrough size={16}/>, () => editor.chain().focus().toggleStrike().run())}
        {button("Highlight", editor.isActive("highlight"), <Highlighter size={16}/>, () => editor.chain().focus().toggleHighlight().run())}
        <span className="notes-toolbar-divider"/>
        {button("Heading 1", editor.isActive("heading", { level: 1 }), <Heading1 size={16}/>, () => editor.chain().focus().toggleHeading({ level: 1 }).run())}
        {button("Heading 2", editor.isActive("heading", { level: 2 }), <Heading2 size={16}/>, () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
        {button("Bullet list", editor.isActive("bulletList"), <List size={16}/>, () => editor.chain().focus().toggleBulletList().run())}
        {button("Numbered list", editor.isActive("orderedList"), <ListOrdered size={16}/>, () => editor.chain().focus().toggleOrderedList().run())}
        {button("Checklist", editor.isActive("taskList"), <CheckSquare size={16}/>, () => editor.chain().focus().toggleTaskList().run())}
        <span className="notes-toolbar-divider"/>
        {button("Blockquote", editor.isActive("blockquote"), <Quote size={16}/>, () => editor.chain().focus().toggleBlockquote().run())}
        {button("Code block", editor.isActive("codeBlock"), <Code size={16}/>, () => editor.chain().focus().toggleCodeBlock().run())}
        {button("Insert table", false, <Table2 size={16}/>, () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}
        {button("Horizontal rule", false, <Minus size={16}/>, () => editor.chain().focus().setHorizontalRule().run())}
        {button("Link", editor.isActive("link"), <Link2 size={16}/>, () => {
          const previous = editor.getAttributes("link").href as string | undefined;
          const href = window.prompt("Link URL (https, http or mailto)", previous ?? "https://");
          if (href === null) return;
          if (!href.trim()) editor.chain().focus().extendMarkRange("link").unsetLink().run();
          else {
            try {
              const parsed = new URL(href.trim());
              if (!["https:", "http:", "mailto:"].includes(parsed.protocol)) return;
              editor.chain().focus().extendMarkRange("link").setLink({ href: parsed.href }).run();
            } catch { /* Invalid URLs are ignored. */ }
          }
        })}
        {button("Align left", editor.isActive({ textAlign: "left" }), <AlignLeft size={16}/>, () => editor.chain().focus().setTextAlign("left").run())}
        {button("Align center", editor.isActive({ textAlign: "center" }), <AlignCenter size={16}/>, () => editor.chain().focus().setTextAlign("center").run())}
        {button("Align right", editor.isActive({ textAlign: "right" }), <AlignRight size={16}/>, () => editor.chain().focus().setTextAlign("right").run())}
        <span className="notes-toolbar-divider"/>
        {button("Undo", false, <Undo2 size={16}/>, () => editor.chain().focus().undo().run())}
        {button("Redo", false, <Redo2 size={16}/>, () => editor.chain().focus().redo().run())}
      </div>}
      <EditorContent editor={editor} className="notes-editor-content"/>
      {editable && <div className="notes-editor-footnote">Rich text · Changes save automatically</div>}
    </div>
  );
}
