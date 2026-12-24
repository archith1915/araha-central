import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ActionIcon, Anchor, Badge, Button, Card, Grid, Group, Modal, Select,
  Stack, Text, TextInput, Textarea, Title
} from "@mantine/core";
import { Pencil1Icon, PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskInput, type TaskRecord } from "../lib/tasks";

type Draft = { title: string; description: string; priority: TaskInput["priority"]; status: TaskInput["status"]; dueAt: string; category: string; tags: string; url: string };
const emptyDraft: Draft = { title: "", description: "", priority: "medium", status: "todo", dueAt: "", category: "", tags: "", url: "" };
const priorityOptions = [{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }, { value: "urgent", label: "Urgent" }];
const statusOptions = [{ value: "todo", label: "To do" }, { value: "in_progress", label: "In progress" }, { value: "completed", label: "Completed" }];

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
  const visible = useMemo(
    () => (tasks.data ?? []).filter(task => [task.title, task.description, task.category ?? "", ...(task.tags ?? [])].join(" ").toLowerCase().includes(search.toLowerCase())),
    [tasks.data, search]
  );

  function openNew() { setEditing(null); setDraft(emptyDraft); setError(""); setDialogOpen(true); }
  function openEdit(task: TaskRecord) {
    setEditing(task);
    setDraft({ title: task.title, description: task.description, priority: task.priority, status: task.status, dueAt: task.dueAt, category: task.category ?? "", tags: (task.tags ?? []).join(", "), url: task.links?.[0]?.url ?? "" });
    setError("");
    setDialogOpen(true);
  }
  function submit(event: FormEvent) { event.preventDefault(); save.mutate(); }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="end">
        <Stack gap={4}>
          <Text c="dimmed" size="xs" fw={600} tt="uppercase">Workspace</Text>
          <Title order={1}>Tasks</Title>
          <Text c="dimmed" size="sm">Capture, prioritise, and move work forward.</Text>
        </Stack>
        <Button color="olive" leftSection={<PlusIcon />} onClick={openNew}>Add task</Button>
      </Group>

      <TextInput placeholder="Search tasks, categories, and tags…" value={search} onChange={event => setSearch(event.currentTarget.value)} />

      {tasks.isLoading && <Text c="dimmed" size="sm">Loading tasks…</Text>}
      {tasks.isError && <Text c="red" size="sm">Unable to load tasks. Check your connection.</Text>}

      <Stack gap="sm">
        {visible.map(task => (
          <Card key={task.id} withBorder radius="md" padding="lg">
            <Stack gap="md">
              <Group align="flex-start" justify="space-between" wrap="nowrap">
                <Stack gap="xs" style={{ flex: 1 }}>
                  <Group gap="xs">
                    <Title order={4}>{task.title}</Title>
                    <Badge color={task.status === "completed" ? "green" : task.priority === "urgent" ? "red" : task.priority === "high" ? "orange" : "gray"} variant="light">
                      {task.status === "completed" ? "Completed" : task.priority}
                    </Badge>
                  </Group>
                  {task.description && <Text c="dimmed" size="sm">{task.description}</Text>}
                  <Group gap={6}>
                    {task.category && <Badge variant="light" color="gray">{task.category}</Badge>}
                    {(task.tags ?? []).map(tag => <Badge key={tag} variant="outline" color="gray">{tag}</Badge>)}
                  </Group>
                  {task.dueAt && <Text c="dimmed" size="xs">Due {task.dueAt}</Text>}
                  {(task.links ?? []).map(link => <Anchor key={link.url} href={link.url} target="_blank" rel="noreferrer" size="sm">{link.label}</Anchor>)}
                </Stack>
                <Group gap={4}>
                  <ActionIcon variant="subtle" color="gray" aria-label="Edit task" onClick={() => openEdit(task)}><Pencil1Icon /></ActionIcon>
                  <ActionIcon variant="subtle" color="gray" aria-label="Delete task" onClick={() => remove.mutate(task.id)}><TrashIcon /></ActionIcon>
                </Group>
              </Group>
              <Select
                aria-label="Task status"
                data={statusOptions}
                value={task.status}
                onChange={status => status && updateTask(uid, task.id, { status: status as TaskRecord["status"] }).then(() => client.invalidateQueries({ queryKey }))}
                w={{ base: "100%", sm: 180 }}
              />
            </Stack>
          </Card>
        ))}
        {!tasks.isLoading && visible.length === 0 && <Card withBorder><Text c="dimmed" size="sm">No tasks match this view.</Text></Card>}
      </Stack>

      <Modal opened={dialogOpen} onClose={() => setDialogOpen(false)} title={editing ? "Edit task" : "New task"} centered size="lg">
        <form onSubmit={submit}>
          <Stack gap="md">
            <TextInput label="Title" value={draft.title} onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} required />
            <Textarea label="Description" value={draft.description} onChange={event => setDraft({ ...draft, description: event.currentTarget.value })} autosize minRows={3} />
            <Grid>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select label="Priority" data={priorityOptions} value={draft.priority} onChange={value => value && setDraft({ ...draft, priority: value as Draft["priority"] })} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select label="Status" data={statusOptions} value={draft.status} onChange={value => value && setDraft({ ...draft, status: value as Draft["status"] })} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="Due date" type="date" value={draft.dueAt} onChange={event => setDraft({ ...draft, dueAt: event.currentTarget.value })} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="Category" value={draft.category} onChange={event => setDraft({ ...draft, category: event.currentTarget.value })} />
              </Grid.Col>
            </Grid>
            <TextInput label="Tags" description="Separate multiple tags with commas." value={draft.tags} onChange={event => setDraft({ ...draft, tags: event.currentTarget.value })} />
            <TextInput label="Link" description="HTTP or HTTPS URL." type="url" value={draft.url} onChange={event => setDraft({ ...draft, url: event.currentTarget.value })} />
            {error && <Text c="red" size="sm">{error}</Text>}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setDialogOpen(false)} type="button">Cancel</Button>
              <Button color="olive" type="submit" loading={save.isPending}>Save task</Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
