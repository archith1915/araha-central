import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ExternalLink, Plus, Search, Trash2, X, ListChecks } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskPriority, type TaskRecord, type TaskStatus, type TaskLink, type TaskSubtask } from "../lib/tasks";

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];
const statusLabels: Record<TaskStatus, string> = { todo: "To do", in_progress: "In progress", completed: "Completed" };

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueAt, setDueAt] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  const [category, setCategory] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [links, setLinks] = useState<TaskLink[]>([]);
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [newSubtask, setNewSubtask] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try { setTasks(await listTasks(user.uid)); }
    catch { setError("Tasks could not be loaded. Check your connection and Firestore access."); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!showForm) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") resetForm();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showForm]);

  const categories = useMemo(() => [...new Set(tasks.map((task) => task.category?.trim()).filter((value): value is string => Boolean(value)))].sort((a,b) => a.localeCompare(b)), [tasks]);
  const visibleTasks = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = tasks.filter((task) => {
      const searchable = [task.title, task.description, task.category ?? "", ...(task.tags ?? []), ...(task.links ?? []).flatMap((link) => [link.label, link.url]), ...(task.subtasks ?? []).map((item) => item.title)].join(" ").toLowerCase();
      return (!needle || searchable.includes(needle))
        && (statusFilter === "all" || task.status === statusFilter)
        && (priorityFilter === "all" || task.priority === priorityFilter)
        && (categoryFilter === "all" || task.category === categoryFilter);
    });
    return filtered.sort((a,b) => {
      if (sortBy === "due") return (a.dueAt || "9999").localeCompare(b.dueAt || "9999");
      if (sortBy === "priority") return priorities.indexOf(b.priority) - priorities.indexOf(a.priority);
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
    });
  }, [tasks, search, statusFilter, priorityFilter, categoryFilter, sortBy]);

  function resetForm() {
    setTitle(""); setDescription(""); setPriority("medium"); setDueAt(""); setReminderAt(""); setCategory(""); setTagsText("");
    setLinks([]); setSubtasks([]); setNewSubtask(""); setShowForm(false);
  }
  function addLink() { setLinks((current) => [...current, { label: "", url: "" }]); }
  function updateLink(index: number, patch: Partial<TaskLink>) {
    setLinks((current) => current.map((link, i) => i === index ? { ...link, ...patch } : link));
  }
  function addSubtask() {
    const value = newSubtask.trim();
    if (!value) return;
    setSubtasks((current) => [...current, value]); setNewSubtask("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user || !title.trim()) return;
    setError("");
    try {
      const cleanLinks = links.filter((link) => link.url.trim()).map((link) => ({ label: link.label.trim() || link.url.trim(), url: link.url.trim() }));
      const cleanTags = [...new Set(tagsText.split(",").map((tag) => tag.trim()).filter(Boolean))];
      const taskSubtasks: TaskSubtask[] = subtasks.map((value) => ({ id: crypto.randomUUID(), title: value, completed: false }));
      await createTask(user.uid, { title: title.trim(), description: description.trim(), priority, status: "todo", dueAt, reminderAt, links: cleanLinks, category: category.trim(), tags: cleanTags, subtasks: taskSubtasks });
      resetForm(); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Task could not be saved."); }
  }
  async function changeStatus(task: TaskRecord, status: TaskStatus) {
    if (!user) return;
    try { await updateTask(user.uid, task.id, { status }); await refresh(); }
    catch { setError("Task status could not be updated."); }
  }
  async function toggleSubtask(task: TaskRecord, subtask: TaskSubtask) {
    if (!user) return;
    const updated = (task.subtasks ?? []).map((item) => item.id === subtask.id ? { ...item, completed: !item.completed } : item);
    try { await updateTask(user.uid, task.id, { subtasks: updated }); await refresh(); }
    catch { setError("Subtask could not be updated."); }
  }
  async function deleteTask(task: TaskRecord) {
    if (!user || !window.confirm(`Delete “${task.title}”?`)) return;
    try { await removeTask(user.uid, task.id); await refresh(); }
    catch { setError("Task could not be deleted."); }
  }

  return <div className="page-stack">
    <div className="page-heading-row"><div><div className="eyebrow">PERSONAL / TASKS</div><h1>Tasks</h1><p className="page-subtitle">Keep track of what needs your attention.</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={16}/> New task</button></div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {showForm && <div className="task-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) resetForm(); }}><section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title"><div className="section-heading"><div><div className="eyebrow">NEW ITEM</div><h2 id="task-modal-title">Create a task</h2></div><button className="icon-button" onClick={resetForm} aria-label="Close form"><X size={18}/></button></div>
      <form className="task-form" onSubmit={submit}>
        <label>Task title<input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?"/></label>
        <label>Description<textarea rows={3} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add useful details (optional)"/></label>
        <div className="task-form-row"><label>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>{priorities.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}</select></label><label>Due date<input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)}/></label></div><label>Reminder (optional)<input type="datetime-local" value={reminderAt} onChange={(e) => setReminderAt(e.target.value)}/><span className="field-hint">Stores your preferred reminder time. Notification delivery is not enabled yet.</span></label>
        <div className="task-form-row"><label>Category<input maxLength={60} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Work, Personal, Learning"/></label><label>Tags<input maxLength={300} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Comma-separated tags"/></label></div>
        <div className="task-subtask-editor"><div className="task-editor-heading">Subtasks <span>{subtasks.length}</span></div><div className="task-inline-add"><input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSubtask(); } }} placeholder="Add a step"/><button type="button" className="secondary-button" onClick={addSubtask}>Add</button></div>{subtasks.map((item, index) => <div className="task-draft-item" key={index}><span>{item}</span><button type="button" className="icon-button" aria-label={`Remove ${item}`} onClick={() => setSubtasks((current) => current.filter((_, i) => i !== index))}><X size={14}/></button></div>)}</div>
        <div className="task-subtask-editor"><div className="task-editor-heading">Links <span>{links.length}</span></div>{links.map((link, index) => <div className="task-link-editor" key={index}><input aria-label={`Link ${index + 1} URL`} type="url" value={link.url} onChange={(e) => updateLink(index, { url: e.target.value })} placeholder="https://example.com"/><input aria-label={`Link ${index + 1} label`} value={link.label} onChange={(e) => updateLink(index, { label: e.target.value })} placeholder="Link label (optional)"/><button type="button" className="icon-button" aria-label="Remove link" onClick={() => setLinks((current) => current.filter((_, i) => i !== index))}><X size={15}/></button></div>)}<button type="button" className="text-action" onClick={addLink}><Plus size={14}/> Add another link</button></div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={resetForm}>Cancel</button><button className="primary-button" type="submit">Save task</button></div>
      </form>
    </section></div>}
    <div className="task-filter-panel">
      <div className="task-toolbar"><div className="search-field"><Search size={17}/><input aria-label="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks, tags, links"/></div><span className="muted-label">{visibleTasks.length} of {tasks.length} tasks</span></div>
      <div className="task-filters"><label>Status<select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Priority<select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option value="all">All priorities</option>{priorities.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Category<select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="all">All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><label>Sort by<select value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="created">Recently created</option><option value="due">Due date</option><option value="priority">Priority</option><option value="title">Title</option></select></label></div>
    </div>
    {loading ? <div className="surface-card task-empty">Loading tasks…</div> : visibleTasks.length === 0 ? <div className="surface-card task-empty"><strong>{search || statusFilter !== "all" || priorityFilter !== "all" || categoryFilter !== "all" ? "No matching tasks" : "No tasks yet"}</strong><p>Adjust your filters or create a task to get started.</p></div> :
      <div className="task-list">{visibleTasks.map((task) => {
        const children = task.subtasks ?? [];
        const doneCount = children.filter((item) => item.completed).length;
        return <article className={`task-row ${task.status === "completed" ? "task-completed" : ""}`} key={task.id}>
          <div className="task-main"><div className="task-title-line"><strong>{task.title}</strong><span className={`priority-pill priority-${task.priority}`}>{task.priority}</span>{task.category && <span className="task-category">{task.category}</span>}</div>{task.description && <p>{task.description}</p>}
            {(task.tags ?? []).length > 0 && <div className="task-tag-list">{task.tags?.map((tag) => <span className="task-tag" key={tag}>#{tag}</span>)}</div>}
            {children.length > 0 && <div className="task-subtask-list"><div className="task-subtask-progress"><ListChecks size={13}/>{doneCount}/{children.length} steps completed</div>{children.map((item) => <label className={`task-subtask ${item.completed ? "is-complete" : ""}`} key={item.id}><input type="checkbox" checked={item.completed} onChange={() => void toggleSubtask(task,item)}/><span>{item.title}</span></label>)}</div>}
            <div className="task-meta">{task.dueAt && <span>Due {new Date(task.dueAt+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>}{(task.links ?? []).map((link,index) => <a key={link.url + index} href={link.url} target="_blank" rel="noopener noreferrer">{link.label || link.url}<ExternalLink size={12}/></a>)}</div>
          </div>
          <div className="task-actions"><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(e) => void changeStatus(task,e.target.value as TaskStatus)}>{Object.entries(statusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><button className="icon-button danger-button" aria-label={`Delete ${task.title}`} onClick={() => void deleteTask(task)}><Trash2 size={16}/></button></div>
        </article>;
      })}</div>}
  </div>;
}
