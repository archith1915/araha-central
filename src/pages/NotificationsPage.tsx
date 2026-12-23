import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, CalendarDays, CheckSquare, Clock3 } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { listTasks } from "../lib/tasks";
import { listCalendarEvents } from "../lib/calendar";
import { listReminders } from "../lib/reminders";

type NotificationItem = { id: string; title: string; source: string; when: string; date: Date; icon: "task" | "event" | "reminder"; detail?: string };

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(value);
}

export function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try {
      const [tasks, events, reminders] = await Promise.all([
        listTasks(user.uid), listCalendarEvents(user.uid), listReminders(user.uid),
      ]);
      const next: NotificationItem[] = [];
      for (const task of tasks) {
        if (!task.reminderAt || task.status === "completed") continue;
        const date = new Date(task.reminderAt);
        if (!Number.isNaN(date.getTime())) next.push({ id: "task-" + task.id, title: task.title, source: "Task", when: formatDate(date), date, icon: "task", detail: task.dueAt ? "Due " + task.dueAt : undefined });
      }
      for (const event of events) {
        if (!event.reminderAt) continue;
        const date = new Date(event.reminderAt);
        if (!Number.isNaN(date.getTime())) next.push({ id: "event-" + event.id, title: event.title, source: "Calendar event", when: formatDate(date), date, icon: "event", detail: event.startAt ? "Event starts " + formatDate(new Date(event.startAt)) : undefined });
      }
      for (const reminder of reminders) {
        if (reminder.status !== "active") continue;
        const value = reminder.snoozedUntil || reminder.dueAt;
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) next.push({ id: "reminder-" + reminder.id, title: reminder.title, source: "Standalone reminder", when: formatDate(date), date, icon: "reminder", detail: reminder.frequency !== "none" ? "Repeats " + reminder.frequency : undefined });
      }
      setItems(next.sort((a, b) => a.date.getTime() - b.date.getTime()));
    } catch {
      setError("Notifications could not be loaded. Check your connection and Firestore access.");
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { void refresh(); }, [refresh]);
  const now = useMemo(() => new Date(), []);
  const upcoming = items.filter((item) => item.date.getTime() >= now.getTime());
  const past = items.filter((item) => item.date.getTime() < now.getTime());
  const Icon = ({ type }: { type: NotificationItem["icon"] }) => type === "task" ? <CheckSquare size={17}/> : type === "event" ? <CalendarDays size={17}/> : <Bell size={17}/>;

  return <div className="page-stack">
    <div className="page-heading-row"><div><div className="eyebrow">PERSONAL / NOTIFICATIONS</div><h1>Notifications</h1><p className="page-subtitle">A consolidated view of reminder times across your workspace.</p></div></div>
    <div className="notification-explainer"><Bell size={17}/><p>This centre brings together task reminders, calendar alerts and your existing standalone reminders. It currently displays saved reminder times only; automatic push, browser or Android notification delivery is not enabled.</p></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {loading ? <div className="surface-card task-empty">Loading notifications…</div> : items.length === 0 ? <div className="surface-card task-empty"><div className="empty-state-icon"><Bell size={19}/></div><strong>No reminder times yet</strong><p>Add a reminder time to a task or calendar event, or create a standalone reminder.</p></div> : <>
      <section className="notification-section"><div className="section-heading"><div><div className="eyebrow">NEXT IN YOUR SCHEDULE</div><h2>Upcoming</h2></div><span className="muted-label">{upcoming.length} items</span></div>
        {upcoming.length === 0 ? <div className="surface-card task-empty">Nothing upcoming.</div> : <div className="notification-list">{upcoming.map((item) => <article className="notification-row" key={item.id}><div className="notification-icon"><Icon type={item.icon}/></div><div className="notification-copy"><strong>{item.title}</strong><span>{item.source} · {item.when}</span>{item.detail && <small>{item.detail}</small>}</div></article>)}</div>}
      </section>
      {past.length > 0 && <section className="notification-section"><div className="section-heading"><div><div className="eyebrow">EARLIER</div><h2>Past reminder times</h2></div><span className="muted-label">{past.length} items</span></div><div className="notification-list notification-list-past">{past.map((item) => <article className="notification-row" key={item.id}><div className="notification-icon"><Icon type={item.icon}/></div><div className="notification-copy"><strong>{item.title}</strong><span>{item.source} · {item.when}</span>{item.detail && <small>{item.detail}</small>}</div><Clock3 size={14} className="notification-past-mark"/></article>)}</div></section>}
    </>}
  </div>;
}
