import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
export type RecurrenceFrequency = "daily" | "weekly" | "monthly" | "yearly";
export type EventRecurrence = { frequency: RecurrenceFrequency; interval: number; until: string | null };
export type CalendarEvent = { id:string; title:string; description:string; location:string; startAt:string; endAt:string; allDay:boolean; reminderAt?:string; recurrence?:EventRecurrence|null; createdAt?:{seconds:number} };
export type CalendarEventInput = Omit<CalendarEvent,"id"|"createdAt">;
function eventsCollection(uid:string) { if(!db)throw new Error("Firebase is not configured.");return collection(db,"users",uid,"calendarEvents"); }
export async function listCalendarEvents(uid:string):Promise<CalendarEvent[]> { const s=await getDocs(query(eventsCollection(uid),orderBy("startAt","asc")));return s.docs.map(d=>({id:d.id,...d.data()} as CalendarEvent)); }
export async function createCalendarEvent(uid:string,input:CalendarEventInput):Promise<void> { await addDoc(eventsCollection(uid),{...input,recurrence:input.recurrence??null,createdAt:serverTimestamp(),updatedAt:serverTimestamp()}); }
export async function updateCalendarEvent(uid:string,id:string,input:CalendarEventInput):Promise<void> { await updateDoc(doc(eventsCollection(uid),id),{...input,recurrence:input.recurrence??null,updatedAt:serverTimestamp()}); }
export async function deleteCalendarEvent(uid:string,id:string):Promise<void> { await deleteDoc(doc(eventsCollection(uid),id)); }
