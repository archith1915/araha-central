import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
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

  return <div className="space-y-8">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="text-xs font-medium uppercase tracking-widest text-muted-foreground">PERSONAL / NOTIFICATIONS</div><h1>Notifications</h1><p className="mt-2 text-sm text-muted-foreground">A consolidated view of reminder times across your workspace.</p></div></div>
    <div className="flex gap-3 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground"><Bell size={17}/><p>This centre brings together task reminders, calendar alerts and your existing standalone reminders. It currently displays saved reminder times only; automatic push, browser or Android notification delivery is not enabled.</p></div>
    {error && <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>}
    {loading ? <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">Loading notifications…</div> : items.length === 0 ? <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"><div className="mb-3 text-muted-foreground"><Bell size={19}/></div><strong>No reminder times yet</strong><p>Add a reminder time to a task or calendar event, or create a standalone reminder.</p></div> : <>
      <section className="space-y-4"><div className="flex items-center justify-between gap-4"><div><div className="text-xs font-medium uppercase tracking-widest text-muted-foreground">NEXT IN YOUR SCHEDULE</div><h2>Upcoming</h2></div><span className="text-sm text-muted-foreground">{upcoming.length} items</span></div>
        {upcoming.length === 0 ? <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">Nothing upcoming.</div> : <div className="space-y-2">{upcoming.map((item) => <Card key={item.id}><CardContent className="flex items-start gap-3 p-4"><div className="grid size-9 shrink-0 place-items-center rounded-md bg-muted"><Icon type={item.icon}/></div><div className="min-w-0 flex-1 space-y-1 text-sm"><strong>{item.title}</strong><span className="text-muted-foreground">{item.source} · {item.when}</span>{item.detail && <Badge variant="secondary">{item.detail}</Badge>}</div></CardContent></Card>)}</div>}
      </section>
      {past.length > 0 && <section className="space-y-4"><div className="flex items-center justify-between gap-4"><div><div className="text-xs font-medium uppercase tracking-widest text-muted-foreground">EARLIER</div><h2>Past reminder times</h2></div><span className="text-sm text-muted-foreground">{past.length} items</span></div><div className="space-y-2 opacity-70">{past.map((item) => <Card key={item.id}><CardContent className="flex items-start gap-3 p-4"><div className="grid size-9 shrink-0 place-items-center rounded-md bg-muted"><Icon type={item.icon}/></div><div className="min-w-0 flex-1 space-y-1 text-sm"><strong>{item.title}</strong><span>{item.source} · {item.when}</span>{item.detail && <small>{item.detail}</small>}</div><Clock3 size={14} className="text-muted-foreground"/></CardContent></Card>)}</div></section>}
    </>}
  </div>;
}
