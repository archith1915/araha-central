import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Archive, ArrowDownToLine, File, FilePlus2, Folder,
  FolderPlus, LockKeyhole, Paperclip, Pin, Plus, Search,
  ShieldCheck, Trash2, UnlockKeyhole, Upload, X
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { NotesEditor } from "../features/notes/NotesEditor";
import { useAuth } from "../providers/AuthProvider";
import {
  createNote, createNoteFolder, deleteNote, deleteNoteAttachment, hasNotesData,
  downloadNoteAttachment, getNotesVaultEnvelope, listNoteAttachments,
  listNoteFolders, listNotes, NOTES_MAX_ATTACHMENT_BYTES, saveNotesVaultEnvelope, updateNote,
  uploadNoteAttachment, type NoteAttachmentRecord, type NoteFolder, type NoteRecord
} from "../lib/notes";
import {
  createNotesVault, decryptNotesBytes, decryptNotesText, encryptNotesBytes,
  encryptNotesText, unlockNotesVaultWithPassphrase, unlockNotesVaultWithRecoveryKey,
  type EncryptedValue, type NotesVaultEnvelope, type UnlockedNotesVault
} from "../lib/notes-crypto";

type NoteView = {
  id: string;
  title: string;
  content: JSONContent;
  tags: string[];
  folderId: string | null;
  pinned: boolean;
  archived: boolean;
  updatedAt: number;
};
type FolderView = { id: string; name: string; parentId: string | null };
type AttachmentView = {
  record: NoteAttachmentRecord;
  name: string;
  contentType: string;
  size: number;
};
type SaveState = "Saved" | "Saving…" | "Unsaved";

const EMPTY_DOCUMENT: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
const NOTE_LIMIT_LABEL = "14 MB per attachment";

function extractDocumentText(node: JSONContent): string {
  const ownText = typeof node.text === "string" ? node.text : "";
  const childText = Array.isArray(node.content) ? node.content.map(extractDocumentText).join(" ") : "";
  return `${ownText} ${childText}`.trim();
}

function timestampValue(value: NoteRecord["updatedAt"]): number {
  return value?.toMillis?.() ?? Date.now();
}

export function NotesPage() {
  const { user } = useAuth();
  const [envelope, setEnvelope] = useState<NotesVaultEnvelope | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [configRetry, setConfigRetry] = useState(0);
  const [vault, setVault] = useState<UnlockedNotesVault | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryKeyToShow, setRecoveryKeyToShow] = useState("");
  const [recoveryConfirmed, setRecoveryConfirmed] = useState(false);
  const [notes, setNotes] = useState<NoteView[]>([]);
  const [folders, setFolders] = useState<FolderView[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null>("all");
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [viewMode, setViewMode] = useState<"view" | "edit">("view");
  const [saveState, setSaveState] = useState<SaveState>("Saved");
  const [attachments, setAttachments] = useState<AttachmentView[]>([]);
  const [uploading, setUploading] = useState(false);

  const selectedNote = notes.find((note) => note.id === selectedId) ?? null;
  const selectedNoteId = selectedNote?.id ?? null;

  useEffect(() => {
    let active = true;
    async function loadVault() {
      if (!user) return;
      setLoading(true);
      setError("");
      try {
        const saved = await getNotesVaultEnvelope(user.uid);
        if (active) { setEnvelope(saved); setConfigLoaded(true); }
      } catch {
        if (active) setError("The Notes security settings could not be loaded. Check your Firebase connection.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadVault();
    return () => { active = false; };
  }, [user, configRetry]);

  const loadWorkspace = useCallback(async (activeVault: UnlockedNotesVault, isCurrent: () => boolean) => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const [noteRecords, folderRecords] = await Promise.all([listNotes(user.uid), listNoteFolders(user.uid)]);
      const decryptedNotes = await Promise.all(noteRecords.map(async (record) => {
        const prefix = `${user.uid}/notes/${record.id}`;
        const [title, content, tags] = await Promise.all([
          decryptNotesText(record.encryptedTitle, activeVault, `${prefix}/title`),
          decryptNotesText(record.encryptedContent, activeVault, `${prefix}/content`),
          decryptNotesText(record.encryptedTags, activeVault, `${prefix}/tags`)
        ]);
        let parsedContent: JSONContent = EMPTY_DOCUMENT;
        try { parsedContent = JSON.parse(content) as JSONContent; } catch { /* Invalid legacy payload remains empty rather than breaking the list. */ }
        let parsedTags: string[] = [];
        try { parsedTags = JSON.parse(tags) as string[]; } catch { /* Ignore malformed tag payload. */ }
        return {
          id: record.id,
          title,
          content: parsedContent,
          tags: Array.isArray(parsedTags) ? parsedTags : [],
          folderId: record.folderId ?? null,
          pinned: record.pinned ?? false,
          archived: record.archived ?? false,
          updatedAt: timestampValue(record.updatedAt)
        } satisfies NoteView;
      }));
      const decryptedFolders = await Promise.all(folderRecords.map(async (record: NoteFolder) => ({
        id: record.id,
        name: await decryptNotesText(record.encryptedName, activeVault, `${user.uid}/folders/${record.id}/name`),
        parentId: record.parentId ?? null
      })));
      if (!isCurrent()) return;
      setNotes(decryptedNotes);
      setFolders(decryptedFolders);
      setSelectedId((current) => current && decryptedNotes.some((note) => note.id === current) ? current : decryptedNotes.find((note) => !note.archived)?.id ?? null);
    } catch {
      if (isCurrent()) setError("Notes could not be decrypted or loaded. Check the vault key and Firebase access.");
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (vault) void loadWorkspace(vault, () => active);
    return () => { active = false; };
  }, [vault, loadWorkspace]);

  const persistNote = useCallback(async (note: NoteView) => {
    if (!user || !vault) return;
    const prefix = `${user.uid}/notes/${note.id}`;
    const [encryptedTitle, encryptedContent, encryptedTags] = await Promise.all([
      encryptNotesText(note.title, vault, `${prefix}/title`),
      encryptNotesText(JSON.stringify(note.content), vault, `${prefix}/content`),
      encryptNotesText(JSON.stringify(note.tags), vault, `${prefix}/tags`)
    ]);
    await updateNote(user.uid, note.id, { encryptedTitle, encryptedContent, encryptedTags, folderId: note.folderId });
  }, [user, vault]);

  useEffect(() => {
    if (!selectedNote || !vault || !user || viewMode !== "edit") return;
    setSaveState("Unsaved");
    const note = selectedNote;
    const timer = window.setTimeout(() => {
      setSaveState("Saving…");
      void persistNote(note)
        .then(() => setSaveState("Saved"))
        .catch(() => {
          setSaveState("Unsaved");
          setError("This note could not be saved. Your latest edits are still on this screen.");
        });
    }, 850);
    return () => window.clearTimeout(timer);
  }, [selectedNote, vault, user, viewMode, persistNote]);

  useEffect(() => {
    let active = true;
    async function loadAttachments() {
      if (!user || !vault || !selectedNoteId) { setAttachments([]); return; }
      setAttachments([]);
      try {
        const records = await listNoteAttachments(user.uid, selectedNoteId);
        const values = await Promise.all(records.map(async (record) => {
          const raw = await decryptNotesText(record.encryptedMetadata, vault, `${user.uid}/notes/${selectedNoteId}/attachments/${record.id}/metadata`);
          const metadata = JSON.parse(raw) as { name: string; contentType: string; size: number };
          return { record, ...metadata };
        }));
        if (active) setAttachments(values);
      } catch {
        if (active) setError("Some attachment details could not be decrypted.");
      }
    }
    void loadAttachments();
    return () => { active = false; };
  }, [user, vault, selectedNoteId]);

  async function setupVault(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || working) return;
    if (passphrase !== confirmPassphrase) { setError("The passphrases do not match."); return; }
    setWorking(true); setError("");
    try {
      if (await hasNotesData(user.uid)) {
        throw new Error("Notes or folders already exist without a vault configuration. Setup has been stopped to protect that data.");
      }
      const created = await createNotesVault(passphrase);
      setEnvelope(created.envelope);
      setVault(created.vault);
      setRecoveryKeyToShow(created.recoveryKey);
      setPassphrase(""); setConfirmPassphrase("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The Notes vault could not be created.");
    } finally { setWorking(false); }
  }

  async function saveEnvelope(value: NotesVaultEnvelope) {
    if (!user) throw new Error("No authenticated account.");
    await saveNotesVaultEnvelope(user.uid, value);
  }

  async function finishVaultSetup() {
    if (!envelope) return;
    setWorking(true); setError("");
    try { await saveEnvelope(envelope); setRecoveryKeyToShow(""); setRecoveryConfirmed(false); }
    catch { setError("The vault could not be saved. Keep this recovery key visible and try again."); }
    finally { setWorking(false); }
  }

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !envelope || working) return;
    setWorking(true); setError("");
    try {
      const unlocked = useRecovery
        ? await unlockNotesVaultWithRecoveryKey(recoveryInput, envelope)
        : await unlockNotesVaultWithPassphrase(passphrase, envelope);
      setVault(unlocked);
      setPassphrase(""); setRecoveryInput("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The Notes vault could not be unlocked.");
    } finally { setWorking(false); }
  }

  async function createNewNote() {
    if (!user || !vault) return;
    if (selectedNote && viewMode === "edit") {
      try { await persistNote(selectedNote); }
      catch { setError("Save the current note before creating another one."); return; }
    }
    const id = crypto.randomUUID();
    const prefix = `${user.uid}/notes/${id}`;
    try {
      const [encryptedTitle, encryptedContent, encryptedTags] = await Promise.all([
        encryptNotesText("", vault, `${prefix}/title`),
        encryptNotesText(JSON.stringify(EMPTY_DOCUMENT), vault, `${prefix}/content`),
        encryptNotesText("[]", vault, `${prefix}/tags`)
      ]);
      await createNote(user.uid, id, { encryptedTitle, encryptedContent, encryptedTags, folderId: selectedFolder === "all" ? null : selectedFolder });
      const note: NoteView = {
        id, title: "", content: EMPTY_DOCUMENT, tags: [],
        folderId: selectedFolder === "all" ? null : selectedFolder,
        pinned: false, archived: false, updatedAt: Date.now()
      };
      setNotes((current) => [note, ...current]);
      setSelectedId(id);
      setViewMode("edit");
      setSaveState("Saved");
    } catch {
      setError("A new note could not be created.");
    }
  }

  async function createFolder() {
    if (!user || !vault) return;
    const name = window.prompt("Folder name");
    if (!name?.trim()) return;
    const id = crypto.randomUUID();
    try {
      const encryptedName = await encryptNotesText(name.trim(), vault, `${user.uid}/folders/${id}/name`);
      await createNoteFolder(user.uid, id, encryptedName, null);
      setFolders((current) => [...current, { id, name: name.trim(), parentId: null }]);
    } catch { setError("The folder could not be created."); }
  }

  function patchSelected(patch: Partial<Pick<NoteView, "title" | "content" | "tags" | "folderId" | "pinned" | "archived">>) {
    if (!selectedId) return;
    setNotes((current) => current.map((note) => note.id === selectedId ? { ...note, ...patch, updatedAt: Date.now() } : note));
  }

  async function flushSelectedNote() {
    if (!selectedNote || viewMode !== "edit") return;
    setSaveState("Saving…");
    try { await persistNote(selectedNote); setSaveState("Saved"); }
    catch { setSaveState("Unsaved"); setError("The note could not be saved. Your latest edits remain on this screen."); }
  }

  async function switchToReadMode() {
    if (selectedNote && viewMode === "edit") {
      try { await persistNote(selectedNote); setSaveState("Saved"); }
      catch { setError("The note could not be saved. Stay in edit mode and try again."); return; }
    }
    setViewMode("view");
  }

  async function selectNote(note: NoteView) {
    if (selectedNote && selectedNote.id !== note.id && viewMode === "edit") {
      try { await persistNote(selectedNote); }
      catch { setError("The current note could not be saved before switching."); return; }
    }
    setSelectedId(note.id);
    setViewMode("view");
    setSaveState("Saved");
  }

  async function removeSelectedNote() {
    if (!user || !selectedNote || !window.confirm("Delete this note and its attachments permanently?")) return;
    try {
      await deleteNote(user.uid, selectedNote.id);
      setNotes((current) => current.filter((note) => note.id !== selectedNote.id));
      setSelectedId(notes.find((note) => note.id !== selectedNote.id && !note.archived)?.id ?? null);
      setAttachments([]);
    } catch { setError("The note could not be deleted."); }
  }

  async function toggleNoteFlag(flag: "pinned" | "archived") {
    if (!user || !selectedNote) return;
    if (viewMode === "edit") {
      try { await persistNote(selectedNote); }
      catch { setError("Save the current note before changing its status."); return; }
    }
    const updated = { ...selectedNote, [flag]: !selectedNote[flag] };
    try {
      await updateNote(user.uid, selectedNote.id, { [flag]: updated[flag] });
      setNotes((current) => current.map((note) => note.id === selectedNote.id ? updated : note));
      if (flag === "archived" && updated.archived) setSelectedId(null);
    } catch { setError("The note could not be updated."); }
  }

  async function uploadAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!user || !vault || !selectedNote || !file) return;
    if (file.size > NOTES_MAX_ATTACHMENT_BYTES) {
      setError(`Choose a file smaller than ${NOTE_LIMIT_LABEL}.`);
      return;
    }
    setUploading(true); setError("");
    const attachmentId = crypto.randomUUID();
    try {
      const encryptedFile = await encryptNotesBytes(await file.arrayBuffer(), vault, `${user.uid}/notes/${selectedNote.id}/attachments/${attachmentId}/file`);
      const encryptedMetadata = await encryptNotesText(JSON.stringify({
        name: file.name, contentType: file.type || "application/octet-stream", size: file.size
      }), vault, `${user.uid}/notes/${selectedNote.id}/attachments/${attachmentId}/metadata`);
      const blob = new Blob([JSON.stringify(encryptedFile)], { type: "application/octet-stream" });
      await uploadNoteAttachment(user.uid, selectedNote.id, attachmentId, encryptedMetadata, blob);
      const record: NoteAttachmentRecord = {
        id: attachmentId,
        encryptedMetadata,
        storagePath: `users/${user.uid}/notes/${selectedNote.id}/${attachmentId}.enc`
      };
      setAttachments((current) => [...current, {
        record, name: file.name, contentType: file.type || "application/octet-stream", size: file.size
      }]);
    } catch {
      setError("The attachment could not be encrypted or uploaded.");
    } finally { setUploading(false); }
  }

  async function openAttachment(attachment: AttachmentView) {
    if (!user || !vault || !selectedNote) return;
    const previewWindow = window.open("about:blank", "_blank");
    if (previewWindow) previewWindow.opener = null;
    try {
      const bytes = await downloadNoteAttachment(user.uid, attachment.record);
      const encrypted = JSON.parse(new TextDecoder().decode(bytes)) as EncryptedValue;
      const plaintext = await decryptNotesBytes(encrypted, vault, `${user.uid}/notes/${selectedNote.id}/attachments/${attachment.record.id}/file`);
      const url = URL.createObjectURL(new Blob([plaintext], { type: attachment.contentType }));
      if (previewWindow) previewWindow.location.href = url;
      else {
        const link = document.createElement("a");
        link.href = url; link.download = attachment.name; link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      previewWindow?.close();
      setError("The attachment could not be decrypted or opened.");
    }
  }

  async function removeAttachment(attachment: AttachmentView) {
    if (!user || !selectedNote || !window.confirm(`Remove “${attachment.name}”?`)) return;
    try {
      await deleteNoteAttachment(user.uid, selectedNote.id, attachment.record);
      setAttachments((current) => current.filter((item) => item.record.id !== attachment.record.id));
    } catch { setError("The attachment could not be removed."); }
  }

  async function lockVault() {
    if (selectedNote && viewMode === "edit") {
      try { await persistNote(selectedNote); }
      catch { setError("The current note could not be saved. Notes remain unlocked."); return; }
    }
    setVault(null); setNotes([]); setFolders([]); setAttachments([]); setSelectedId(null);
    setPassphrase(""); setConfirmPassphrase(""); setRecoveryInput(""); setError("");
  }

  const visibleNotes = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return notes.filter((note) => {
      if (note.archived !== showArchived) return false;
      if (selectedFolder !== "all" && note.folderId !== selectedFolder) return false;
      return !needle || [note.title, ...note.tags, extractDocumentText(note.content)].join(" ").toLowerCase().includes(needle);
    }).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, search, selectedFolder, showArchived]);

  if (loading && !vault && !configLoaded) {
    return <div className="page-stack"><div className="eyebrow">PRIVATE WORKSPACE / NOTES</div><h1>Notes</h1><div className="surface-card task-empty">Preparing your private Notes workspace…</div></div>;
  }

  if (!configLoaded && !loading) {
    return <div className="notes-lock-screen"><div className="notes-lock-card"><div className="notes-lock-icon"><LockKeyhole size={23}/></div><h1>Notes unavailable</h1><p>The Notes security settings could not be read. No new vault will be created until this is resolved.</p>{error && <div className="form-error" role="alert">{error}</div>}<button className="primary-button" onClick={() => { setError(""); setLoading(true); setConfigRetry((value) => value + 1); }}>Retry</button></div></div>;
  }

  if (!vault) {
    return <div className="notes-lock-screen">
      <div className="notes-lock-card">
        <div className="notes-lock-icon"><LockKeyhole size={23}/></div>
        <div className="eyebrow">ARAHA CENTRAL / PRIVATE NOTES</div>
        <h1>{envelope ? "Unlock your notes" : "Create your Notes vault"}</h1>
        <p>{envelope
          ? "Your notes and attachments are encrypted on this device before they are saved to Firebase."
          : "Create a private encryption vault. Your passphrase is never sent to Firebase, and your recovery key is the only alternative way to unlock your notes."}</p>
        {error && <div className="form-error" role="alert">{error}</div>}
        {envelope ? <form className="notes-lock-form" onSubmit={unlock}>
          <label>{useRecovery ? "Recovery key" : "Passphrase"}
            <input
              required
              type={useRecovery ? "text" : "password"}
              autoComplete="current-password"
              value={useRecovery ? recoveryInput : passphrase}
              onChange={(event) => useRecovery ? setRecoveryInput(event.target.value) : setPassphrase(event.target.value)}
              placeholder={useRecovery ? "Paste your recovery key" : "Enter your Notes passphrase"}
            />
          </label>
          <button className="primary-button" disabled={working} type="submit"><UnlockKeyhole size={15}/>{working ? "Unlocking…" : "Unlock Notes"}</button>
          <button className="text-action" type="button" onClick={() => { setUseRecovery((value) => !value); setError(""); }}>{useRecovery ? "Use passphrase instead" : "Use recovery key"}</button>
        </form> : <form className="notes-lock-form" onSubmit={setupVault}>
          <label>Passphrase<input required minLength={12} type="password" autoComplete="new-password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} placeholder="At least 12 characters"/></label>
          <label>Confirm passphrase<input required minLength={12} type="password" autoComplete="new-password" value={confirmPassphrase} onChange={(event) => setConfirmPassphrase(event.target.value)} placeholder="Enter it again"/></label>
          <button className="primary-button" disabled={working} type="submit"><ShieldCheck size={15}/>{working ? "Creating vault…" : "Create secure vault"}</button>
          <small>Keep your passphrase and recovery key safe. Araha Central cannot recover them for you.</small>
        </form>}
      </div>
    </div>;
  }

  if (recoveryKeyToShow && !recoveryConfirmed) {
    return <div className="notes-lock-screen"><div className="notes-lock-card notes-recovery-card">
      <div className="notes-lock-icon"><ShieldCheck size={23}/></div>
      <div className="eyebrow">ONE-TIME RECOVERY SETUP</div>
      <h1>Save your recovery key</h1>
      <p>This key can unlock your Notes vault if you forget the passphrase. It is shown only now. Store it somewhere secure and separate from this account.</p>
      <div className="notes-recovery-key">{recoveryKeyToShow}</div>
      <button className="secondary-button" type="button" onClick={() => void navigator.clipboard.writeText(recoveryKeyToShow)}>Copy recovery key</button>
      <label className="notes-recovery-confirm"><input type="checkbox" checked={recoveryConfirmed} onChange={(event) => setRecoveryConfirmed(event.target.checked)}/> I have saved this recovery key somewhere safe.</label>
      <button className="primary-button" disabled={!recoveryConfirmed || working} onClick={() => void finishVaultSetup()}>{working ? "Saving vault…" : "Continue to Notes"}</button>
    </div></div>;
  }

  return <div className="notes-workspace">
    <aside className="notes-sidebar">
      <div className="notes-sidebar-top"><div><div className="eyebrow">PERSONAL / KNOWLEDGE</div><h1>Notes</h1></div><button className="icon-button" aria-label="New note" onClick={() => void createNewNote()}><Plus size={19}/></button></div>
      <div className="notes-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your notes"/></div>
      <button className={`notes-folder-link ${selectedFolder === "all" && !showArchived ? "active" : ""}`} onClick={() => { setSelectedFolder("all"); setShowArchived(false); }}><File size={16}/> All notes <span>{notes.filter((note) => !note.archived).length}</span></button>
      <div className="notes-folder-heading"><span>FOLDERS</span><button className="icon-button" aria-label="Create folder" onClick={() => void createFolder()}><FolderPlus size={15}/></button></div>
      {folders.map((folder) => <button key={folder.id} className={`notes-folder-link ${selectedFolder === folder.id ? "active" : ""}`} onClick={() => { setSelectedFolder(folder.id); setShowArchived(false); }}><Folder size={15}/>{folder.name}</button>)}
      <button className={`notes-folder-link notes-archive-link ${showArchived ? "active" : ""}`} onClick={() => { setShowArchived(true); setSelectedFolder("all"); }}><Archive size={15}/> Archived</button>
      <div className="notes-sidebar-foot"><LockKeyhole size={13}/> End-to-end encrypted vault<button type="button" className="text-action" onClick={() => void lockVault()}>Lock</button></div>
    </aside>

    <section className="notes-list-panel">
      <div className="notes-list-header"><div><strong>{showArchived ? "Archived" : selectedFolder === "all" ? "All notes" : folders.find((folder) => folder.id === selectedFolder)?.name ?? "Folder"}</strong><span>{visibleNotes.length} notes</span></div><button className="primary-button notes-new-button" onClick={() => void createNewNote()}><Plus size={15}/> New</button></div>
      {loading ? <div className="notes-list-empty">Loading notes…</div> : visibleNotes.length === 0 ? <div className="notes-list-empty"><FilePlus2 size={23}/><strong>No notes here yet</strong><span>Create a note to start collecting your ideas.</span></div> : <div className="notes-list-items">
        {visibleNotes.map((note) => <button key={note.id} className={`notes-list-item ${selectedId === note.id ? "active" : ""}`} onClick={() => void selectNote(note)}>
          <span className="notes-list-item-title">{note.pinned && <Pin size={12}/>} {note.title || "Untitled note"}</span>
          <span className="notes-list-item-preview">{note.tags.length ? note.tags.map((tag) => `#${tag}`).join(" · ") : "No tags"}</span>
          <span className="notes-list-item-date">{new Date(note.updatedAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</span>
        </button>)}
      </div>}
    </section>

    <main className="notes-document-panel">
      {error && <div className="form-error notes-inline-error" role="alert">{error}<button className="icon-button" onClick={() => setError("")} aria-label="Dismiss error"><X size={14}/></button></div>}
      {!selectedNote ? <div className="notes-document-empty"><div className="notes-empty-mark"><FilePlus2 size={25}/></div><h2>Select a note</h2><p>Choose a note from the list or create a new one.</p><button className="primary-button" onClick={() => void createNewNote()}><Plus size={15}/> Create note</button></div> : <>
        <div className="notes-document-toolbar">
          <div className="notes-document-status"><span className="notes-save-indicator"/>{saveState}</div>
          <div className="notes-document-actions">
            <button className={`secondary-button notes-mode-button ${viewMode === "view" ? "active" : ""}`} onClick={() => void switchToReadMode()}>Read</button>
            <button className={`secondary-button notes-mode-button ${viewMode === "edit" ? "active" : ""}`} onClick={() => setViewMode("edit")}>Edit</button>
            <button className="icon-button" title={selectedNote.pinned ? "Unpin note" : "Pin note"} aria-label={selectedNote.pinned ? "Unpin note" : "Pin note"} onClick={() => void toggleNoteFlag("pinned")}><Pin size={16}/></button>
            <button className="icon-button" title={selectedNote.archived ? "Unarchive note" : "Archive note"} aria-label={selectedNote.archived ? "Unarchive note" : "Archive note"} onClick={() => void toggleNoteFlag("archived")}><Archive size={16}/></button>
            <button className="icon-button danger-button" title="Delete note" aria-label="Delete note" onClick={() => void removeSelectedNote()}><Trash2 size={16}/></button>
          </div>
        </div>
        <div className="notes-document-scroll" onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) void flushSelectedNote(); }}>
          {viewMode === "edit"
            ? <input className="notes-title-input" aria-label="Note title" value={selectedNote.title} onChange={(event) => patchSelected({ title: event.target.value })} placeholder="Untitled note" maxLength={180}/>
            : <h2 className="notes-view-title">{selectedNote.title || "Untitled note"}</h2>}
          {viewMode === "edit" && <div className="notes-document-meta">
            <select aria-label="Move to folder" value={selectedNote.folderId ?? ""} onChange={(event) => patchSelected({ folderId: event.target.value || null })}>
              <option value="">No folder</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
            </select>
            <input aria-label="Tags, comma separated" value={selectedNote.tags.join(", ")} onChange={(event) => patchSelected({ tags: [...new Set(event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean))] })} placeholder="Add tags, separated by commas"/>
          </div>}
          <NotesEditor key={selectedNote.id} content={selectedNote.content} editable={viewMode === "edit"} onChange={(content) => patchSelected({ content })}/>
          <section className="notes-attachments">
            <div className="notes-attachments-heading"><div><Paperclip size={15}/><strong>Attachments</strong><span>{attachments.length}</span></div>
              {viewMode === "edit" && <label className="notes-attach-button"><Upload size={14}/>{uploading ? "Uploading…" : "Attach file"}<input type="file" disabled={uploading} onChange={(event) => void uploadAttachment(event)}/></label>}
            </div>
            {attachments.length === 0 ? <p className="notes-attachments-empty">{viewMode === "edit" ? "Add files, images or documents to this note." : "No attachments."}</p> : <div className="notes-attachment-list">
              {attachments.map((attachment) => <div className="notes-attachment-row" key={attachment.record.id}>
                <div className="notes-attachment-icon"><File size={17}/></div><div className="notes-attachment-copy"><strong>{attachment.name}</strong><span>{(attachment.size / 1024 / 1024).toFixed(2)} MB · {attachment.contentType}</span></div>
                <button className="icon-button" title="Open or download attachment" aria-label={`Open ${attachment.name}`} onClick={() => void openAttachment(attachment)}><ArrowDownToLine size={15}/></button>
                {viewMode === "edit" && <button className="icon-button danger-button" title="Remove attachment" aria-label={`Remove ${attachment.name}`} onClick={() => void removeAttachment(attachment)}><X size={15}/></button>}
              </div>)}
            </div>}
            {viewMode === "edit" && <small>Files are encrypted before upload. Maximum size: {NOTE_LIMIT_LABEL}.</small>}
          </section>
        </div>
      </>}
    </main>
  </div>;
}
