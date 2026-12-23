import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import { Checkbox } from "../components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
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

  return <div className="space-y-8">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="text-xs font-medium uppercase tracking-widest text-muted-foreground">PERSONAL / TASKS</div><h1>Tasks</h1><p className="mt-2 text-sm text-muted-foreground">Keep track of what needs your attention.</p></div><Button className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50" onClick={() => setShowForm(true)}><Plus size={16}/> New task</Button></div>
    {error && <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>}
    {showForm && <Dialog open={showForm} onOpenChange={(open)=>{if(!open)resetForm();}}><DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Create a task</DialogTitle></DialogHeader><Button className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground" onClick={resetForm} aria-label="Close form"><X size={18}/></Button>
      <form className="space-y-4" onSubmit={submit}>
        <Label className="grid gap-2">Task title<Input required maxLength={160} value={title} onChange={(e)=>(e.target.value)=>setTitle(e.target.value)} placeholder="What needs to be done?"/></Label>
        <Label className="grid gap-2">Description<Textarea rows={3} maxLength={3000} value={description} onChange={(e)=>(e.target.value)=>setDescription(e.target.value)} placeholder="Add useful details (optional)"/></Label>
        <div className="grid gap-4 sm:grid-cols-2"><Label className="grid gap-2">Priority<Select value={priority} onValueChange={(value)=>setPriority(value as TaskPriority)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{priorities.map((p) => <SelectItem key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</SelectItem>)}</SelectContent></Select></Label><Label className="grid gap-2">Due date<Input type="date" value={dueAt} onChange={(e)=>(e.target.value)=>setDueAt(e.target.value)}/></Label></div><Label className="grid gap-2">Reminder (optional)<Input type="datetime-local" value={reminderAt} onChange={(e)=>(e.target.value)=>setReminderAt(e.target.value)}/><span className="text-xs text-muted-foreground">Stores your preferred reminder time. Notification delivery is not enabled yet.</span></Label>
        <div className="grid gap-4 sm:grid-cols-2"><Label className="grid gap-2">Category<Input maxLength={60} value={category} onChange={(e)=>(e.target.value)=>setCategory(e.target.value)} placeholder="e.g. Work, Personal, Learning"/></Label><Label className="grid gap-2">Tags<Input maxLength={300} value={tagsText} onChange={(e)=>(e.target.value)=>setTagsText(e.target.value)} placeholder="Comma-separated tags"/></Label></div>
        <div className="space-y-3 rounded-md border p-4"><div className="flex items-center justify-between text-sm font-medium">Subtasks <span>{subtasks.length}</span></div><div className="flex gap-2"><Input value={newSubtask} onChange={(e)=>(e.target.value)=>setNewSubtask(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSubtask(); } }} placeholder="Add a step"/><Button type="button" className="inline-flex items-center justify-center rounded-md border bg-background px-3 py-2 text-sm hover:bg-accent" onClick={addSubtask}>Add</Button></div>{subtasks.map((item, index) => <div className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm" key={index}><span>{item}</span><Button type="button" className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground" aria-label={`Remove ${item}`} onClick={() => setSubtasks((current) => current.filter((_, i) => i !== index))}><X size={14}/></Button></div>)}</div>
        <div className="space-y-3 rounded-md border p-4"><div className="flex items-center justify-between text-sm font-medium">Links <span>{links.length}</span></div>{links.map((link, index) => <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" key={index}><Input aria-label={`Link ${index + 1} URL`} type="url" value={link.url} onChange={(e)=>(e.target.value)=>updateLink(index, { url: e.target.value })} placeholder="https://example.com"/><Input aria-label={`Link ${index + 1} label`} value={link.label} onChange={(e)=>(e.target.value)=>updateLink(index, { label: e.target.value })} placeholder="Link label (optional)"/><Button type="button" className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground" aria-label="Remove link" onClick={() => setLinks((current) => current.filter((_, i) => i !== index))}><X size={15}/></Button></div>)}<Button type="button" className="inline-flex items-center gap-1 text-sm text-primary hover:underline" onClick={addLink}><Plus size={14}/> Add another link</Button></div>
        <div className="flex justify-end gap-2 pt-2"><Button type="button" className="inline-flex items-center justify-center rounded-md border bg-background px-3 py-2 text-sm hover:bg-accent" onClick={resetForm}>Cancel</Button><Button className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50" type="submit">Save task</Button></div>
      </form>
    </DialogContent></Dialog>}
    <div className="space-y-4 rounded-lg border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex h-10 items-center gap-2 rounded-md border bg-background px-3"><Search size={17}/><Input aria-label="Search tasks" value={search} onChange={(e)=>(e.target.value)=>setSearch(e.target.value)} placeholder="Search tasks, tags, links"/></div><span className="text-sm text-muted-foreground">{visibleTasks.length} of {tasks.length} tasks</span></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Label className="grid gap-2">Status<Select value={statusFilter} onValueChange={(value)=>setStatusFilter(value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{Object.entries(statusLabels).map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></Label><Label className="grid gap-2">Priority<Select value={priorityFilter} onValueChange={(value)=>setPriorityFilter(value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All priorities</SelectItem>{priorities.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Label><Label className="grid gap-2">Category<Select value={categoryFilter} onValueChange={(value)=>setCategoryFilter(value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Label><Label className="grid gap-2">Sort by<Select value={sortBy} onValueChange={(value)=>setSortBy(value)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="created">Recently created</SelectItem><SelectItem value="due">Due date</SelectItem><SelectItem value="priority">Priority</SelectItem><SelectItem value="title">Title</SelectItem></SelectContent></Select></Label></div>
    </div>
    {loading ? <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">Loading tasks…</div> : visibleTasks.length === 0 ? <div className="rounded-lg border bg-card text-card-foreground shadow-sm flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"><strong>{search || statusFilter !== "all" || priorityFilter !== "all" || categoryFilter !== "all" ? "No matching tasks" : "No tasks yet"}</strong><p>Adjust your filters or create a task to get started.</p></div> :
      <div className="space-y-3">{visibleTasks.map((task) => {
        const children = task.subtasks ?? [];
        const doneCount = children.filter((item) => item.completed).length;
        return <Card key={task.id}><CardContent className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between ${task.status === "completed" ? "opacity-60" : ""}`}>
          <div className="min-w-0 flex-1 space-y-2"><div className="flex flex-wrap items-center gap-2 text-sm font-medium"><strong>{task.title}</strong><Badge variant={task.priority === "urgent" || task.priority === "high" ? "destructive" : task.priority === "medium" ? "secondary" : "outline"}>{task.priority}</Badge>{task.category && <Badge variant="outline">{task.category}</Badge>}</div>{task.description && <p>{task.description}</p>}
            {(task.tags ?? []).length > 0 && <div className="flex flex-wrap gap-1">{task.tags?.map((tag) => <Badge variant="secondary" key={tag}>#{tag}</Badge>)}</div>}
            {children.length > 0 && <div className="mt-3 space-y-2 rounded-md bg-muted/50 p-3"><div className="flex items-center gap-2 text-xs text-muted-foreground"><ListChecks size={13}/>{doneCount}/{children.length} steps completed</div>{children.map((item) => <Label className={`flex items-center gap-2 text-sm ${item.completed ? "text-muted-foreground line-through" : ""}`} key={item.id}><Checkbox checked={item.completed} onCheckedChange={() => void toggleSubtask(task,item)}/><span>{item.title}</span></Label>)}</div>}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">{task.dueAt && <span>Due {new Date(task.dueAt+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>}{(task.links ?? []).map((link,index) => <a key={link.url + index} href={link.url} target="_blank" rel="noopener noreferrer">{link.label || link.url}<ExternalLink size={12}/></a>)}</div>
          </div>
          <div className="flex items-center gap-2"><Select value={task.status} onValueChange={(value)=>void changeStatus(task,value as TaskStatus)}><SelectTrigger className="w-full" aria-label="Task status"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(statusLabels).map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select><Button className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground text-destructive hover:bg-destructive/10" aria-label={`Delete ${task.title}`} onClick={() => void deleteTask(task)}><Trash2 size={16}/></Button></div>
        </CardContent></Card>;
      })}</div>}
  </div>;
}
