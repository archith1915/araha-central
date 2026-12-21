import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
export type ReminderFrequency = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type ReminderRecord = { id:string; title:string; notes:string; dueAt:string; frequency:ReminderFrequency; interval:number; repeatUntil:string; status:"active"|"completed"; snoozedUntil:string; createdAt?:{seconds:number} };
export type ReminderInput = Omit<ReminderRecord,"id"|"status"|"snoozedUntil"|"createdAt">;
function reminderCollection(uid:string){if(!db)throw new Error("Firebase is not configured.");return collection(db,"users",uid,"reminders");}
export async function listReminders(uid:string):Promise<ReminderRecord[]>{const s=await getDocs(query(reminderCollection(uid),orderBy("dueAt","asc")));return s.docs.map(d=>({id:d.id,...d.data()} as ReminderRecord));}
export async function createReminder(uid:string,input:ReminderInput):Promise<void>{await addDoc(reminderCollection(uid),{...input,status:"active",snoozedUntil:"",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});}
export async function updateReminder(uid:string,id:string,input:ReminderInput):Promise<void>{await updateDoc(doc(reminderCollection(uid),id),{...input,updatedAt:serverTimestamp()});}
export async function advanceReminder(uid:string,id:string,nextDueAt:string):Promise<void>{await updateDoc(doc(reminderCollection(uid),id),{dueAt:nextDueAt,snoozedUntil:"",updatedAt:serverTimestamp()});}
export async function completeReminder(uid:string,id:string):Promise<void>{await updateDoc(doc(reminderCollection(uid),id),{status:"completed",completedAt:serverTimestamp(),snoozedUntil:"",updatedAt:serverTimestamp()});}
export async function reopenReminder(uid:string,id:string):Promise<void>{await updateDoc(doc(reminderCollection(uid),id),{status:"active",updatedAt:serverTimestamp()});}
export async function snoozeReminder(uid:string,id:string,until:string):Promise<void>{await updateDoc(doc(reminderCollection(uid),id),{snoozedUntil:until,updatedAt:serverTimestamp()});}
export async function removeReminder(uid:string,id:string):Promise<void>{await deleteDoc(doc(reminderCollection(uid),id));}
