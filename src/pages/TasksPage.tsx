import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, Dialog, Flex, Grid, Heading, IconButton, Select, Text, TextArea, TextField } from "@radix-ui/themes";
import { Cross2Icon, Pencil1Icon, PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskInput, type TaskRecord } from "../lib/tasks";

type Draft = { title: string; description: string; priority: TaskInput["priority"]; status: TaskInput["status"]; dueAt: string; category: string; tags: string; url: string };
const emptyDraft: Draft = { title: "", description: "", priority: "medium", status: "todo", dueAt: "", category: "", tags: "", url: "" };

export function TasksPage() {
  const { user } = useAuth();
  const uid = user!.uid;
  const client = useQueryClient();
  const queryKey = ["tasks", uid];
  const tasks = useQuery({ queryKey, queryFn: () => listTasks(uid) });
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const input: TaskInput = {
        title: draft.title.trim(), description: draft.description.trim(), priority: draft.priority,
        status: draft.status, dueAt: draft.dueAt, category: draft.category.trim(),
        tags: draft.tags.split(",").map(value => value.trim()).filter(Boolean),
        links: draft.url.trim() ? [{ label: draft.url.trim(), url: draft.url.trim() }] : [],
        subtasks: editing?.subtasks ?? []
      };
      if (!input.title) throw new Error("Enter a task title.");
      if (editing) await updateTask(uid, editing.id, input);
      else await createTask(uid, input);
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey }); setDialogOpen(false); setEditing(null); setDraft(emptyDraft); },
    onError: cause => setError(cause instanceof Error ? cause.message : "Unable to save task.")
  });
  const remove = useMutation({ mutationFn: (id: string) => removeTask(uid, id), onSuccess: () => client.invalidateQueries({ queryKey }) });
  const visible = useMemo(() => (tasks.data ?? []).filter(task => [task.title, task.description, task.category ?? "", ...(task.tags ?? [])].join(" ").toLowerCase().includes(search.toLowerCase())), [tasks.data, search]);

  function openNew() { setEditing(null); setDraft(emptyDraft); setError(""); setDialogOpen(true); }
  function openEdit(task: TaskRecord) {
    setEditing(task);
    setDraft({ title: task.title, description: task.description, priority: task.priority, status: task.status, dueAt: task.dueAt, category: task.category ?? "", tags: (task.tags ?? []).join(", "), url: task.links?.[0]?.url ?? "" });
    setError(""); setDialogOpen(true);
  }
  function submit(event: FormEvent) { event.preventDefault(); save.mutate(); }

  return <Flex direction="column" gap="4">
    <Flex justify="between" align="center" wrap="wrap" gap="3"><BoxTitle /><Button onClick={openNew}><PlusIcon /> Add task</Button></Flex>
    <TextField.Root placeholder="Search tasks, categories, and tags…" value={search} onChange={event => setSearch(event.target.value)} />
    {tasks.isLoading && <Text color="gray">Loading tasks…</Text>}
    {tasks.isError && <Text color="red">Unable to load tasks. Check your connection.</Text>}
    <Flex direction="column" gap="2">
      {visible.map(task => <Card key={task.id} size="3"><Flex align="start" justify="between" gap="3">
        <Flex direction="column" gap="2" flexGrow="1">
          <Flex align="center" gap="2" wrap="wrap"><Heading size="3" weight="medium">{task.title}</Heading><Badge color={task.status === "completed" ? "green" : task.priority === "urgent" ? "red" : task.priority === "high" ? "orange" : "gray"}>{task.status === "completed" ? "Completed" : task.priority}</Badge></Flex>
          {task.description && <Text color="gray" size="2">{task.description}</Text>}
          <Flex gap="2" wrap="wrap">{task.category && <Badge variant="soft">{task.category}</Badge>}{(task.tags ?? []).map(tag => <Badge key={tag} color="gray" variant="outline">{tag}</Badge>)}</Flex>
          {task.dueAt && <Text size="1" color="gray">Due {task.dueAt}</Text>}
          {(task.links ?? []).map(link => <Text key={link.url} size="2"><a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></Text>)}
        </Flex>
        <Flex gap="1">
          <IconButton variant="ghost" color="gray" aria-label="Edit task" onClick={() => openEdit(task)}><Pencil1Icon /></IconButton>
          <IconButton variant="ghost" color="gray" aria-label="Delete task" onClick={() => remove.mutate(task.id)}><TrashIcon /></IconButton>
        </Flex>
      </Flex>
      <Flex justify="end" mt="3">
        <Select.Root value={task.status} onValueChange={status => updateTask(uid, task.id, { status: status as TaskRecord["status"] }).then(() => client.invalidateQueries({ queryKey }))}>
          <Select.Trigger aria-label="Task status" />
          <Select.Content><Select.Item value="todo">To do</Select.Item><Select.Item value="in_progress">In progress</Select.Item><Select.Item value="completed">Completed</Select.Item></Select.Content>
        </Select.Root>
      </Flex>
      </Card>)}
      {!tasks.isLoading && visible.length === 0 && <Card><Text color="gray">No tasks match this view.</Text></Card>}
    </Flex>
    <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
      <Dialog.Content maxWidth="600px">
        <Flex justify="between" align="center"><Dialog.Title>{editing ? "Edit task" : "New task"}</Dialog.Title><Dialog.Close><IconButton variant="ghost" color="gray"><Cross2Icon /></IconButton></Dialog.Close></Flex>
        <form onSubmit={submit}><Flex direction="column" gap="3">
          <label><Text size="2" weight="medium">Title</Text><TextField.Root mt="1" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} required /></label>
          <label><Text size="2" weight="medium">Description</Text><TextArea mt="1" value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
          <Grid columns="2" gap="3">
            <label><Text size="2" weight="medium">Priority</Text><Select.Root value={draft.priority} onValueChange={priority => setDraft({ ...draft, priority: priority as Draft["priority"] })}><Select.Trigger mt="1" /><Select.Content><Select.Item value="low">Low</Select.Item><Select.Item value="medium">Medium</Select.Item><Select.Item value="high">High</Select.Item><Select.Item value="urgent">Urgent</Select.Item></Select.Content></Select.Root></label>
            <label><Text size="2" weight="medium">Status</Text><Select.Root value={draft.status} onValueChange={status => setDraft({ ...draft, status: status as Draft["status"] })}><Select.Trigger mt="1" /><Select.Content><Select.Item value="todo">To do</Select.Item><Select.Item value="in_progress">In progress</Select.Item><Select.Item value="completed">Completed</Select.Item></Select.Content></Select.Root></label>
            <label><Text size="2" weight="medium">Due date</Text><TextField.Root mt="1" type="date" value={draft.dueAt} onChange={event => setDraft({ ...draft, dueAt: event.target.value })} /></label>
            <label><Text size="2" weight="medium">Category</Text><TextField.Root mt="1" value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })} /></label>
          </Grid>
          <label><Text size="2" weight="medium">Tags (comma separated)</Text><TextField.Root mt="1" value={draft.tags} onChange={event => setDraft({ ...draft, tags: event.target.value })} /></label>
          <label><Text size="2" weight="medium">Link (HTTP or HTTPS)</Text><TextField.Root mt="1" type="url" value={draft.url} onChange={event => setDraft({ ...draft, url: event.target.value })} /></label>
          {error && <Text color="red" size="2">{error}</Text>}
          <Flex justify="end" gap="2"><Dialog.Close><Button type="button" variant="soft" color="gray">Cancel</Button></Dialog.Close><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save task"}</Button></Flex>
        </Flex></form>
      </Dialog.Content>
    </Dialog.Root>
  </Flex>;
}

function BoxTitle() {
  return <Flex direction="column" gap="1"><Text size="2" color="gray">WORKSPACE</Text><Heading size="7" weight="medium">Tasks</Heading><Text color="gray" size="2">Capture, prioritise, and move work forward.</Text></Flex>;
}
