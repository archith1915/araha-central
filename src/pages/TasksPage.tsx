import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, Checkbox, DatePicker, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography, message } from "antd";
import type { TableProps } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskLink, type TaskPriority, type TaskRecord, type TaskStatus, type TaskSubtask } from "../lib/tasks";

type TaskFormValues = {
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  category?: string;
  dueAt?: Dayjs | null;
  tags?: string;
  links?: TaskLink[];
  subtasks?: { title: string }[];
};

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" }
];
const statusOptions = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" }
];
const priorityColor: Record<TaskPriority, string> = {
  low: "default",
  medium: "blue",
  high: "orange",
  urgent: "red"
};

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
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<TaskFormValues>();

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      setTasks(await listTasks(user.uid));
    } catch {
      setError("Tasks could not be loaded. Check your connection and Firestore access.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void refresh(); }, [refresh]);

  const categories = useMemo(
    () => [...new Set(tasks.map((task) => task.category?.trim()).filter((value): value is string => Boolean(value)))].sort(),
    [tasks]
  );

  const visibleTasks = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = tasks.filter((task) => {
      const searchable = [
        task.title,
        task.description,
        task.category ?? "",
        ...(task.tags ?? []),
        ...(task.links ?? []).flatMap((link) => [link.label, link.url]),
        ...(task.subtasks ?? []).map((item) => item.title)
      ].join(" ").toLowerCase();
      return (!needle || searchable.includes(needle))
        && (statusFilter === "all" || task.status === statusFilter)
        && (priorityFilter === "all" || task.priority === priorityFilter)
        && (categoryFilter === "all" || task.category === categoryFilter);
    });
    return filtered.sort((a, b) => {
      if (sortBy === "due") return (a.dueAt || "9999").localeCompare(b.dueAt || "9999");
      if (sortBy === "priority") return priorityOptions.findIndex((item) => item.value === b.priority) - priorityOptions.findIndex((item) => item.value === a.priority);
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
    });
  }, [tasks, search, statusFilter, priorityFilter, categoryFilter, sortBy]);

  function startCreate() {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ priority: "medium", status: "todo", links: [], subtasks: [] });
    setOpen(true);
  }

  function startEdit(task: TaskRecord) {
    setEditing(task);
    form.setFieldsValue({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      category: task.category ?? "",
      dueAt: task.dueAt ? dayjs(task.dueAt) : null,
      tags: (task.tags ?? []).join(", "),
      links: task.links ?? [],
      subtasks: (task.subtasks ?? []).map((item) => ({ title: item.title }))
    });
    setOpen(true);
  }

  async function submit(values: TaskFormValues) {
    if (!user) return;
    setSaving(true);
    try {
      const links = (values.links ?? []).filter((link) => link.url?.trim()).map((link) => ({
        label: link.label?.trim() || link.url.trim(),
        url: link.url.trim()
      }));
      const tags = [...new Set((values.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean))];
      const subtasks: TaskSubtask[] = (values.subtasks ?? [])
        .filter((item) => item.title?.trim())
        .map((item) => ({
          id: editing?.subtasks?.find((existing) => existing.title === item.title.trim())?.id ?? crypto.randomUUID(),
          title: item.title.trim(),
          completed: editing?.subtasks?.find((existing) => existing.title === item.title.trim())?.completed ?? false
        }));
      const payload = {
        title: values.title.trim(),
        description: values.description?.trim() ?? "",
        priority: values.priority,
        status: values.status,
        category: values.category?.trim() ?? "",
        dueAt: values.dueAt?.format("YYYY-MM-DD") ?? "",
        links,
        tags,
        subtasks
      };
      if (editing) {
        await updateTask(user.uid, editing.id, payload);
        message.success("Task updated");
      } else {
        await createTask(user.uid, payload);
        message.success("Task created");
      }
      setOpen(false);
      setEditing(null);
      form.resetFields();
      await refresh();
    } catch (cause) {
      message.error(cause instanceof Error ? cause.message : "Task could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(task: TaskRecord, status: TaskStatus) {
    if (!user) return;
    try {
      await updateTask(user.uid, task.id, { status });
      await refresh();
    } catch {
      message.error("Task status could not be updated.");
    }
  }

  async function toggleSubtask(task: TaskRecord, subtask: TaskSubtask, checked: boolean) {
    if (!user) return;
    const subtasks = (task.subtasks ?? []).map((item) => item.id === subtask.id ? { ...item, completed: checked } : item);
    try {
      await updateTask(user.uid, task.id, { subtasks });
      await refresh();
    } catch {
      message.error("Subtask could not be updated.");
    }
  }

  async function deleteTask(task: TaskRecord) {
    if (!user) return;
    try {
      await removeTask(user.uid, task.id);
      await refresh();
      message.success("Task deleted");
    } catch {
      message.error("Task could not be deleted.");
    }
  }

  const columns: TableProps<TaskRecord>["columns"] = [
    {
      title: "Task",
      dataIndex: "title",
      key: "title",
      render: (value: string, task) => (
        <Space direction="vertical">
          <Typography.Text strong>{value}</Typography.Text>
          {task.description && <Typography.Text type="secondary">{task.description}</Typography.Text>}
          {(task.tags ?? []).map((tag) => <Tag key={tag}>{tag}</Tag>)}
          {(task.links ?? []).map((link) => <Typography.Link key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label}</Typography.Link>)}
        </Space>
      )
    },
    { title: "Category", dataIndex: "category", key: "category", responsive: ["md"], render: (value?: string) => value || "—" },
    { title: "Priority", dataIndex: "priority", key: "priority", render: (value: TaskPriority) => <Tag color={priorityColor[value]}>{value.toUpperCase()}</Tag> },
    { title: "Due", dataIndex: "dueAt", key: "dueAt", responsive: ["sm"], render: (value: string) => value || "—" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (value: TaskStatus, task) => <Select value={value} options={statusOptions} onChange={(next: TaskStatus) => void changeStatus(task, next)} />
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, task) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} aria-label="Edit task" onClick={() => startEdit(task)} />
          <Popconfirm title="Delete this task?" onConfirm={() => void deleteTask(task)}>
            <Button type="text" danger icon={<DeleteOutlined />} aria-label="Delete task" />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <Space direction="vertical">
      <Typography.Title level={2}>Tasks</Typography.Title>
      <Typography.Paragraph type="secondary">Keep track of what needs your attention.</Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} />}
      <Card>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All statuses" }, ...statusOptions]} />
          <Select value={priorityFilter} onChange={setPriorityFilter} options={[{ value: "all", label: "All priorities" }, ...priorityOptions]} />
          <Select value={categoryFilter} onChange={setCategoryFilter} options={[{ value: "all", label: "All categories" }, ...categories.map((value) => ({ value, label: value }))]} />
          <Select value={sortBy} onChange={setSortBy} options={[{ value: "created", label: "Newest first" }, { value: "due", label: "Due date" }, { value: "priority", label: "Priority" }, { value: "title", label: "Title" }]} />
          <Button type="primary" icon={<PlusOutlined />} onClick={startCreate}>New task</Button>
        </Space>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={visibleTasks}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          expandable={{
            expandedRowRender: (task) => (
              <Space direction="vertical">
                <Typography.Text strong>Subtasks</Typography.Text>
                {(task.subtasks ?? []).length === 0 ? <Typography.Text type="secondary">No subtasks</Typography.Text> : (task.subtasks ?? []).map((subtask) => (
                  <Checkbox key={subtask.id} checked={subtask.completed} onChange={(event) => void toggleSubtask(task, subtask, event.target.checked)}>{subtask.title}</Checkbox>
                ))}
              </Space>
            )
          }}
        />
      </Card>
      <Modal
        title={editing ? "Edit task" : "Create task"}
        open={open}
        onCancel={() => { setOpen(false); setEditing(null); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText={editing ? "Save changes" : "Create task"}
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="title" label="Task title" rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={160} />
          </Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={3} maxLength={3000} /></Form.Item>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}><Select options={statusOptions} /></Form.Item>
          <Form.Item name="priority" label="Priority" rules={[{ required: true }]}><Select options={priorityOptions} /></Form.Item>
          <Form.Item name="category" label="Category"><Input maxLength={60} /></Form.Item>
          <Form.Item name="dueAt" label="Due date"><DatePicker /></Form.Item>
          <Form.Item name="tags" label="Tags" extra="Separate tags with commas"><Input /></Form.Item>
          <Form.List name="links">
            {(fields, { add, remove }) => (
              <Space direction="vertical">
                <Typography.Text strong>Links</Typography.Text>
                {fields.map(({ key, name, ...rest }) => (
                  <Space key={key}>
                    <Form.Item {...rest} name={[name, "label"]}><Input placeholder="Label" /></Form.Item>
                    <Form.Item {...rest} name={[name, "url"]} rules={[{ type: "url" }]}><Input placeholder="https://example.com" /></Form.Item>
                    <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                  </Space>
                ))}
                <Button type="dashed" onClick={() => add({ label: "", url: "" })}>Add link</Button>
              </Space>
            )}
          </Form.List>
          <Form.List name="subtasks">
            {(fields, { add, remove }) => (
              <Space direction="vertical">
                <Typography.Text strong>Subtasks</Typography.Text>
                {fields.map(({ key, name, ...rest }) => (
                  <Space key={key}>
                    <Form.Item {...rest} name={[name, "title"]}><Input placeholder="Subtask title" /></Form.Item>
                    <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                  </Space>
                ))}
                <Button type="dashed" onClick={() => add({ title: "" })}>Add subtask</Button>
              </Space>
            )}
          </Form.List>
        </Form>
      </Modal>
    </Space>
  );
}