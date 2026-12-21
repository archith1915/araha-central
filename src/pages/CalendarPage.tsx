import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight, Plus, X, CalendarDays, MapPin, Clock3, Trash2 } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, updateCalendarEvent, type CalendarEvent, type CalendarEventInput } from "../lib/calendar";

type View = "month" | "agenda";
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (value: number) => String(value).padStart(2, "0");
const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const dateFromKey = (value: string) => new Date(`${value}T12:00:00`);
const monthLabel = (date: Date) => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(date);
const formatTime = (value: string) => value ? new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(value)) : "";

export function CalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cursor, setCursor] = useState(() => new Date());
  const [view, setView] = useState<View>("month");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [allDay, setAllDay] = useState(false);
  const today = dateKey(new Date());

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try { setEvents(await listCalendarEvents(user.uid)); }
    catch { setError("Calendar events could not be loaded. Check your connection and Firestore access."); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);

  const monthStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = new Date(cursor.getFullYear(), cursor.getMonth(), 1 - monthStart.getDay());
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart); date.setDate(gridStart.getDate()+index); return date;
  });
  const monthEvents = useMemo(() => events.filter((event) => {
    const start = event.startAt.slice(0,10);
    return start.startsWith(`${cursor.getFullYear()}-${pad(cursor.getMonth()+1)}`);
  }), [events,cursor]);
  const agendaEvents = useMemo(() => [...events].sort((a,b) => a.startAt.localeCompare(b.startAt)), [events]);

  function resetForm() {
    setShowForm(false); setEditing(null); setTitle(""); setDescription(""); setLocation(""); setStartAt(""); setEndAt(""); setAllDay(false);
  }
  function openNew(date = today) {
    setEditing(null); setTitle(""); setDescription(""); setLocation(""); setAllDay(false);
    setStartAt(`${date}T09:00`); setEndAt(`${date}T10:00`); setShowForm(true);
  }
  function openEdit(event: CalendarEvent) {
    setEditing(event); setTitle(event.title); setDescription(event.description || ""); setLocation(event.location || "");
    setStartAt(event.startAt); setEndAt(event.endAt); setAllDay(event.allDay); setShowForm(true);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user || !title.trim() || !startAt || !endAt) return;
    if (new Date(endAt) < new Date(startAt)) { setError("End time must be after the start time."); return; }
    const input: CalendarEventInput = { title: title.trim(), description: description.trim(), location: location.trim(), startAt, endAt, allDay };
    try {
      if (editing) await updateCalendarEvent(user.uid, editing.id, input);
      else await createCalendarEvent(user.uid, input);
      resetForm(); await refresh();
    } catch { setError("The event could not be saved."); }
  }
  async function removeEvent(event: CalendarEvent) {
    if (!user || !window.confirm(`Delete “${event.title}”?`)) return;
    try { await deleteCalendarEvent(user.uid, event.id); await refresh(); }
    catch { setError("The event could not be deleted."); }
  }
  function shiftMonth(amount: number) { setCursor((current) => new Date(current.getFullYear(), current.getMonth()+amount, 1)); }
  function showDateEvents(date: Date) {
    return events.filter((event) => event.startAt.slice(0,10) === dateKey(date)).sort((a,b) => a.startAt.localeCompare(b.startAt));
  }

  return <div className="page-stack">
    <div className="page-heading-row"><div><div className="eyebrow">PERSONAL / CALENDAR</div><h1>Calendar</h1><p className="page-subtitle">Your time, organised in one place.</p></div><button className="primary-button" onClick={() => openNew()}><Plus size={16}/> New event</button></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    <div className="calendar-toolbar">
      <div className="calendar-controls"><button className="calendar-nav-button" onClick={() => setCursor(new Date())}>Today</button><button className="icon-button" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={19}/></button><button className="icon-button" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight size={19}/></button><strong className="calendar-month-title">{monthLabel(cursor)}</strong></div>
      <div className="calendar-view-switch"><button className={`calendar-view-button ${view==="month"?"active":""}`} onClick={() => setView("month")}>Month</button><button className={`calendar-view-button ${view==="agenda"?"active":""}`} onClick={() => setView("agenda")}>Agenda</button></div>
    </div>
    {loading ? <div className="surface-card task-empty">Loading calendar…</div> : view === "month" ? <div className="calendar-grid">
      {weekdays.map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}
      {days.map((date) => {
        const key = dateKey(date); const items = showDateEvents(date);
        return <div key={key} className={`calendar-cell ${date.getMonth()!==cursor.getMonth()?"outside-month":""} ${key===today?"today":""}`} onDoubleClick={() => openNew(key)}>
          <div className="calendar-day-number">{date.getDate()}</div>
          {items.slice(0,3).map((item) => <button key={item.id} className="calendar-event-chip" title={item.title} onClick={() => openEdit(item)}>{item.allDay ? "" : formatTime(item.startAt)+" "}{item.title}</button>)}
          {items.length>3 && <div className="calendar-more">+{items.length-3} more</div>}
        </div>;
      })}
    </div> : <div className="calendar-event-list">
      {agendaEvents.length===0 ? <div className="calendar-empty">No events yet. Create an event to start filling your calendar.</div> : agendaEvents.map((event) => <article className="calendar-event-row" key={event.id}><div className="calendar-event-date">{new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short"}).format(dateFromKey(event.startAt.slice(0,10)))}</div><div className="calendar-event-copy"><strong>{event.title}</strong><span>{event.allDay ? "All day" : `${formatTime(event.startAt)} – ${formatTime(event.endAt)}`}{event.location ? ` · ${event.location}` : ""}</span></div><button className="icon-button" aria-label={`Edit ${event.title}`} onClick={() => openEdit(event)}><CalendarDays size={16}/></button><button className="icon-button danger-button" aria-label={`Delete ${event.title}`} onClick={() => void removeEvent(event)}><Trash2 size={15}/></button></article>)}
    </div>}
    {view==="month" && monthEvents.length===0 && !loading && <div className="muted-label">No events this month. Select a date and create your first event.</div>}
    {showForm && <div className="calendar-modal-backdrop" onMouseDown={(event) => { if (event.target===event.currentTarget) resetForm(); }}><section className="calendar-modal" role="dialog" aria-modal="true" aria-labelledby="calendar-form-title">
      <div className="section-heading"><div><div className="eyebrow">{editing?"EDIT EVENT":"NEW EVENT"}</div><h2 id="calendar-form-title">{editing?"Update event":"Create an event"}</h2></div><button className="icon-button" aria-label="Close event form" onClick={resetForm}><X size={18}/></button></div>
      <form className="calendar-form" onSubmit={submit}>
        <label>Event title<input required maxLength={160} value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="What is happening?"/></label>
        <label>Description<textarea maxLength={3000} value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="Additional details (optional)"/></label>
        <label>Location<input maxLength={200} value={location} onChange={(e)=>setLocation(e.target.value)} placeholder="Location (optional)"/></label>
        <label className="calendar-all-day"><input type="checkbox" checked={allDay} onChange={(e)=>setAllDay(e.target.checked)}/> All-day event</label>
        <div className="task-form-row"><label>Starts<input required type="datetime-local" value={startAt} onChange={(e)=>setStartAt(e.target.value)}/></label><label>Ends<input required type="datetime-local" value={endAt} onChange={(e)=>setEndAt(e.target.value)}/></label></div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={resetForm}>Cancel</button><button className="primary-button" type="submit">Save event</button></div>
      </form>
    </section></div>}
  </div>;
}
