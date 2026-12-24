import {
  collection, deleteDoc, doc, getDoc, getDocs, orderBy, query,
  serverTimestamp, setDoc, updateDoc, type Timestamp
} from "firebase/firestore";
import {
  deleteObject, getBytes, ref, uploadBytes
} from "firebase/storage";
import { db, storage } from "./firebase";
import type { EncryptedValue, NotesVaultEnvelope } from "./notes-crypto";

export type NoteRecord = {
  id: string;
  encryptedTitle: EncryptedValue;
  encryptedContent: EncryptedValue;
  encryptedTags: EncryptedValue;
  folderId: string | null;
  pinned: boolean;
  archived: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type NoteFolder = {
  id: string;
  encryptedName: EncryptedValue;
  parentId: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

export type NoteAttachmentRecord = {
  id: string;
  encryptedMetadata: EncryptedValue;
  storagePath: string;
  createdAt?: Timestamp;
};

export type NoteAttachmentMetadata = {
  name: string;
  contentType: string;
  size: number;
};

export type EncryptedNoteInput = Pick<NoteRecord, "encryptedTitle" | "encryptedContent" | "encryptedTags" | "folderId">;

function requireFirestore() {
  if (!db) throw new Error("Firebase Firestore is not configured.");
  return db;
}

function requireStorage() {
  if (!storage) throw new Error("Firebase Storage is not configured.");
  return storage;
}

function notesCollection(uid: string) {
  return collection(requireFirestore(), "users", uid, "notes");
}

function foldersCollection(uid: string) {
  return collection(requireFirestore(), "users", uid, "noteFolders");
}

function noteDocument(uid: string, noteId: string) {
  return doc(notesCollection(uid), noteId);
}

function attachmentsCollection(uid: string, noteId: string) {
  return collection(noteDocument(uid, noteId), "attachments");
}

export async function getNotesVaultEnvelope(uid: string): Promise<NotesVaultEnvelope | null> {
  const snapshot = await getDoc(doc(requireFirestore(), "users", uid, "notesVault", "config"));
  if (!snapshot.exists()) return null;
  return snapshot.data() as NotesVaultEnvelope;
}

export async function saveNotesVaultEnvelope(uid: string, envelope: NotesVaultEnvelope): Promise<void> {
  await setDoc(doc(requireFirestore(), "users", uid, "notesVault", "config"), {
    ...envelope,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function listNotes(uid: string): Promise<NoteRecord[]> {
  const snapshot = await getDocs(query(notesCollection(uid), orderBy("updatedAt", "desc")));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as NoteRecord));
}

export async function createNote(uid: string, input: EncryptedNoteInput): Promise<string> {
  const noteRef = doc(notesCollection(uid));
  await setDoc(noteRef, {
    ...input,
    pinned: false,
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return noteRef.id;
}

export async function updateNote(
  uid: string,
  noteId: string,
  input: Partial<EncryptedNoteInput> & { pinned?: boolean; archived?: boolean }
): Promise<void> {
  await updateDoc(noteDocument(uid, noteId), { ...input, updatedAt: serverTimestamp() });
}

export async function deleteNote(uid: string, noteId: string): Promise<void> {
  const attachmentSnapshot = await getDocs(attachmentsCollection(uid, noteId));
  const bucket = requireStorage();
  await Promise.all(attachmentSnapshot.docs.map(async (item) => {
    const attachment = item.data() as NoteAttachmentRecord;
    await deleteObject(ref(bucket, attachment.storagePath)).catch(() => undefined);
  }));
  await Promise.all(attachmentSnapshot.docs.map((item) => deleteDoc(item.ref)));
  await deleteDoc(noteDocument(uid, noteId));
}

export async function listNoteFolders(uid: string): Promise<NoteFolder[]> {
  const snapshot = await getDocs(query(foldersCollection(uid), orderBy("createdAt", "asc")));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as NoteFolder));
}

export async function createNoteFolder(
  uid: string,
  encryptedName: EncryptedValue,
  parentId: string | null
): Promise<string> {
  const folderRef = doc(foldersCollection(uid));
  await setDoc(folderRef, {
    encryptedName,
    parentId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return folderRef.id;
}

export async function updateNoteFolder(
  uid: string,
  folderId: string,
  patch: { encryptedName?: EncryptedValue; parentId?: string | null }
): Promise<void> {
  await updateDoc(doc(foldersCollection(uid), folderId), { ...patch, updatedAt: serverTimestamp() });
}

export async function deleteNoteFolder(uid: string, folderId: string): Promise<void> {
  await deleteDoc(doc(foldersCollection(uid), folderId));
}

export async function listNoteAttachments(uid: string, noteId: string): Promise<NoteAttachmentRecord[]> {
  const snapshot = await getDocs(query(attachmentsCollection(uid, noteId), orderBy("createdAt", "asc")));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as NoteAttachmentRecord));
}

export async function uploadNoteAttachment(
  uid: string,
  noteId: string,
  file: File,
  encryptedMetadata: EncryptedValue,
  encryptedFile: Blob
): Promise<string> {
  const bucket = requireStorage();
  const attachmentRef = doc(attachmentsCollection(uid, noteId));
  const storagePath = `users/${uid}/notes/${noteId}/${attachmentRef.id}.enc`;
  await uploadBytes(ref(bucket, storagePath), encryptedFile, {
    contentType: "application/octet-stream",
    customMetadata: { encrypted: "true", version: "1" }
  });
  try {
    await setDoc(attachmentRef, {
      encryptedMetadata,
      storagePath,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    await deleteObject(ref(bucket, storagePath)).catch(() => undefined);
    throw error;
  }
  return attachmentRef.id;
}

export async function downloadNoteAttachment(uid: string, attachment: NoteAttachmentRecord): Promise<ArrayBuffer> {
  if (!attachment.storagePath.startsWith(`users/${uid}/notes/`)) {
    throw new Error("Attachment path does not belong to the signed-in account.");
  }
  return getBytes(ref(requireStorage(), attachment.storagePath));
}

export async function deleteNoteAttachment(uid: string, noteId: string, attachment: NoteAttachmentRecord): Promise<void> {
  if (!attachment.storagePath.startsWith(`users/${uid}/notes/`)) {
    throw new Error("Attachment path does not belong to the signed-in account.");
  }
  await deleteObject(ref(requireStorage(), attachment.storagePath));
  await deleteDoc(doc(attachmentsCollection(uid), attachment.id));
}

export const NOTES_MAX_ATTACHMENT_BYTES = 14 * 1024 * 1024;
