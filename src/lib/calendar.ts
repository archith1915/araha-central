import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  createdAt?: { seconds: number };
};
export type CalendarEventInput = Omit<CalendarEvent, "id" | "createdAt">;

function eventsCollection(uid: string) {
  if (!db) throw new Error("Firebase is not configured.");
  return collection(db, "users", uid, "calendarEvents");
}
export async function listCalendarEvents(uid: string): Promise<CalendarEvent[]> {
  const snapshot = await getDocs(query(eventsCollection(uid), orderBy("startAt", "asc")));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as CalendarEvent));
}
export async function createCalendarEvent(uid: string, input: CalendarEventInput): Promise<void> {
  await addDoc(eventsCollection(uid), { ...input, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
}
export async function updateCalendarEvent(uid: string, id: string, input: CalendarEventInput): Promise<void> {
  await updateDoc(doc(eventsCollection(uid), id), { ...input, updatedAt: serverTimestamp() });
}
export async function deleteCalendarEvent(uid: string, id: string): Promise<void> {
  await deleteDoc(doc(eventsCollection(uid), id));
}
