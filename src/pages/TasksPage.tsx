import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ExternalLink, Plus, Search, Trash2, X } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskPriority, type TaskRecord, type TaskStatus } from "../lib/tasks";

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];
const statusLabels: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", completed: "Completed" };

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueAt, setDueAt] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try { setTasks(await listTasks(user.uid)); }
    catch { setError("Tasks could not be loaded. Check your connection and Firestore access."); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);

  const visibleTasks = useMemo(() => tasks.filter((task) => (task.title + " " + task.description).toLowerCase().includes(search.toLowerCase())), [tasks, search]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user || !title.trim()) return;
    setError("");
    try {
      const links = linkUrl.trim() ? [{ label: linkLabel.trim() || linkUrl.trim(), url: linkUrl.trim() }] : [];
      await createTask(user.uid, { title: title.trim(), description: description.trim(), priority, status: "todo", dueAt, links });
      setTitle(""); setDescription(""); setPriority("medium"); setDueAt(""); setLinkUrl(""); setLinkLabel(""); setShowForm(false);
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Task could not be saved."); }
  }
  async function changeStatus(task: TaskRecord, status: TaskStatus) {
    if (!user) return;
    try { await updateTask(user.uid, task.id, { status }); await refresh(); }
    catch { setError("Task status could not be updated."); }
  }
  async function deleteTask(task: TaskRecord) {
    if (!user || !window.confirm(`Delete “${task.title}”?`)) return;
    try { await removeTask(user.uid, task.id); await refresh(); }
    catch { setError("Task could not be deleted."); }
  }

  return <div className="page-stack">
    <div className="page-heading-row"><div><div className="eyebrow">PERSONAL / TASKS</div><h1>Tasks</h1><p className="page-subtitle">Keep track of what needs your attention.</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={16}/> New task</button></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {showForm && <section className="surface-card task-form-card"><div className="section-heading"><div><div className="eyebrow">NEW ITEM</div><h2>Create a task</h2></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
      <form className="task-form" onSubmit={submit}>
        <label>Task title<input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?"/></label>
        <label>Description<textarea rows={3} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add useful details (optional)"/></label>
        <div className="task-form-row"><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>{priorities.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}</select></label><label>Due date<input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)}/></label></div>
        <div className="task-form-row"><label>Link URL<input type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://example.com"/></label><label>Link label<input value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Reference / document"/></label></div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary-button" type="submit">Save task</button></div>
      </form>
    </section>}
    <div className="task-toolbar"><div className="search-field"><Search size={17}/><input aria-label="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks"/></div><span className="muted-label">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span></div>
    {loading ? <div className="surface-card task-empty">Loading tasks…</div> : visibleTasks.length === 0 ? <div className="surface-card task-empty"><strong>{search ? "No matching tasks" : "No tasks yet"}</strong><p>{search ? "Try another search term." : "Create your first task to start organising your day."}</p></div> :
      <div className="task-list">{visibleTasks.map((task) => <article className={`task-row ${task.status === "completed" ? "task-completed" : ""}`} key={task.id}>
        <div className="task-main"><div className="task-title-line"><strong>{task.title}</strong><span className={`priority-pill priority-${task.priority}`}>{task.priority}</span></div>{task.description && <p>{task.description}</p>}<div className="task-meta">{task.dueAt && <span>Due {new Date(task.dueAt+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>}{task.links.map((link) => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label}<ExternalLink size={12}/></a>)}</div></div>
        <div className="task-actions"><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(e) => void changeStatus(task,e.target.value as TaskStatus)}>{Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><button className="icon-button danger-button" aria-label={`Delete ${task.title}`} onClick={() => void deleteTask(task)}><Trash2 size={16}/></button></div>
      </article>)}</div>}
  </div>;
}
