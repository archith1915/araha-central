import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from "firebase/firestore";
import { db } from "./firebase";

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus = "todo" | "in_progress" | "completed";
export type TaskLink = { label: string; url: string };
export type TaskSubtask = { id: string; title: string; completed: boolean };
export type TaskRecord = {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueAt: string;
  links: TaskLink[];
  category?: string;
  tags?: string[];
  subtasks?: TaskSubtask[];
  createdAt?: Timestamp;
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
function sanitiseLinks(links: TaskLink[] = []): TaskLink[] {
  return links.filter((link) => link.url.trim()).map((link) => ({
    label: link.label.trim() || link.url.trim(),
    url: safeHttpUrl(link.url.trim())
  }));
}
export async function listTasks(uid: string): Promise<TaskRecord[]> {
  const snapshot = await getDocs(query(taskCollection(uid), orderBy("createdAt", "desc")));
  return snapshot.docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      ...data,
      links: Array.isArray(data.links) ? data.links : [],
      tags: Array.isArray(data.tags) ? data.tags : [],
      subtasks: Array.isArray(data.subtasks) ? data.subtasks : []
    } as TaskRecord;
  });
}
export type TaskInput = Omit<TaskRecord, "id" | "createdAt">;
export async function createTask(uid: string, input: TaskInput): Promise<void> {
  await addDoc(taskCollection(uid), {
    ...input,
    links: sanitiseLinks(input.links),
    category: (input.category ?? "").trim(),
    tags: [...new Set((input.tags ?? []).map((tag) => tag.trim()).filter(Boolean))],
    subtasks: input.subtasks ?? [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}
export async function updateTask(uid: string, id: string, patch: Partial<Omit<TaskRecord, "id" | "createdAt">>): Promise<void> {
  const data = {
    ...patch,
    ...(patch.links ? { links: sanitiseLinks(patch.links) } : {}),
    ...(patch.tags ? { tags: [...new Set(patch.tags.map((tag) => tag.trim()).filter(Boolean))] } : {}),
    updatedAt: serverTimestamp()
  };
  await updateDoc(doc(taskCollection(uid), id), data);
}
export async function removeTask(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(taskCollection(uid), id));
}
