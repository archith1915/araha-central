import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "./firebase";

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "completed";
export type TaskLink = { label: string; url: string };
export type TaskRecord = {
  id: string; title: string; description: string; priority: TaskPriority;
  status: TaskStatus; dueAt: string; links: TaskLink[]; createdAt?: Timestamp;
};

function taskCollection(uid: string) {
  if (!db) throw new Error("Firebase is not configured.");
  return collection(db, "users", uid, "tasks");
}
function safeHttpUrl(raw: string): string {
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only HTTP and HTTPS links are allowed.");
  return url.toString();
}
export async function listTasks(uid: string): Promise<TaskRecord[]> {
  const snapshot = await getDocs(query(taskCollection(uid), orderBy("createdAt", "desc")));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as TaskRecord);
}
export async function createTask(uid: string, input: Omit<TaskRecord, "id" | "createdAt">): Promise<void> {
  const links = input.links.map((link) => ({ label: link.label.trim(), url: safeHttpUrl(link.url.trim()) }));
  await addDoc(taskCollection(uid), { ...input, links, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}
export async function updateTask(uid: string, id: string, patch: Partial<Omit<TaskRecord, "id" | "createdAt">>): Promise<void> {
  const data = { ...patch, ...(patch.links ? { links: patch.links.map((link) => ({ label: link.label.trim(), url: safeHttpUrl(link.url.trim()) })) } : {}), updatedAt: serverTimestamp() };
  await updateDoc(doc(taskCollection(uid), id), data);
}
export async function removeTask(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(taskCollection(uid), id));
}
