import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, DatePicker, Form, Input, Modal, Select, Space, Table, Tag, Typography, Popconfirm, message } from "antd";
import type { TableProps } from "antd";
import { PlusOutlined, SearchOutlined, DeleteOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useAuth } from "../providers/AuthProvider";
import { createTask, listTasks, removeTask, updateTask, type TaskPriority, type TaskRecord, type TaskStatus } from "../lib/tasks";

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];
const statusOptions = [{ value: "todo", label: "To do" }, { value: "in_progress", label: "In progress" }, { value: "completed", label: "Completed" }];
const priorityColor: Record<TaskPriority, string> = { low: "default", medium: "blue", high: "orange", urgent: "red" };

export function TasksPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError("");
    try { setTasks(await listTasks(user.uid)); }
    catch { setError("Tasks could not be loaded. Check your connection and Firestore access."); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  const filtered = useMemo(() => tasks.filter((task) => [task.title, task.description, task.category ?? "", ...(task.tags ?? [])].join(" ").toLowerCase().includes(search.toLowerCase())), [tasks, search]);
  async function submit(values: { title: string; description?: string; priority: TaskPriority; category?: string; dueAt?: Dayjs | null; reminderAt?: Dayjs | null; links?: { label?: string; url: string }[] }) {
    if (!user) return;
    setSaving(true);
    try {
      await createTask(user.uid, {
        title: values.title.trim(), description: values.description ?? "", priority: values.priority,
        status: "todo", category: values.category ?? "", dueAt: values.dueAt?.format("YYYY-MM-DD") ?? "",
        reminderAt: values.reminderAt?.format("YYYY-MM-DDTHH:mm") ?? "",
        links: (values.links ?? []).map((link) => ({ label: link.label ?? "", url: link.url })),
        tags: [], subtasks: []
      });
      message.success("Task created");
      form.resetFields(); setOpen(false); await refresh();
    } catch (e) { message.error(e instanceof Error ? e.message : "Task could not be saved."); }
    finally { setSaving(false); }
  }
  async function setStatus(task: TaskRecord, status: TaskStatus) {
    if (!user) return;
    try { await updateTask(user.uid, task.id, { status }); await refresh(); }
    catch { message.error("Task status could not be updated."); }
  }
  async function deleteTask(task: TaskRecord) {
    if (!user) return;
    try { await removeTask(user.uid, task.id); await refresh(); message.success("Task deleted"); }
    catch { message.error("Task could not be deleted."); }
  }
  const columns: TableProps<TaskRecord>["columns"] = [
    { title: "Task", dataIndex: "title", key: "title", render: (value: string, task) => <Space direction="vertical" size={0}><Typography.Text strong>{value}</Typography.Text>{task.description && <Typography.Text type="secondary">{task.description}</Typography.Text>}</Space> },
    { title: "Category", dataIndex: "category", key: "category", responsive: ["md"], render: (value?: string) => value || "—" },
    { title: "Priority", dataIndex: "priority", key: "priority", render: (value: TaskPriority) => <Tag color={priorityColor[value]}>{value.toUpperCase()}</Tag> },
    { title: "Due", dataIndex: "dueAt", key: "dueAt", responsive: ["sm"], render: (value: string) => value || "—" },
    { title: "Status", dataIndex: "status", key: "status", render: (value: TaskStatus, task) => <Select size="small" value={value} options={statusOptions} style={{ minWidth: 120 }} onChange={(next: TaskStatus) => void setStatus(task, next)} /> },
    { title: "", key: "actions", render: (_, task) => <Popconfirm title="Delete this task?" onConfirm={() => void deleteTask(task)}><Button type="text" danger icon={<DeleteOutlined />} aria-label="Delete task" /></Popconfirm> }
  ];
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <Space align="center" style={{ width: "100%", justifyContent: "space-between" }} wrap><div><Typography.Title level={2}>Tasks</Typography.Title><Typography.Text type="secondary">Keep track of what needs your attention.</Typography.Text></div><Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>New task</Button></Space>
    {error && <Alert type="error" showIcon message={error} />}
    <CardLike>
      <Space style={{ marginBottom: 16 }} wrap><Input allowClear prefix={<SearchOutlined />} placeholder="Search tasks" value={search} onChange={(event) => setSearch(event.target.value)} style={{ width: 280 }} /><Typography.Text type="secondary">{filtered.length} of {tasks.length} tasks</Typography.Text></Space>
      <Table rowKey="id" columns={columns} dataSource={filtered} loading={loading} pagination={{ pageSize: 10, showSizeChanger: true }} />
    </CardLike>
    <Modal title="Create a task" open={open} onCancel={() => { setOpen(false); form.resetFields(); }} onOk={() => form.submit()} confirmLoading={saving} okText="Save task">
      <Form form={form} layout="vertical" initialValues={{ priority: "medium" }} onFinish={submit}>
        <Form.Item name="title" label="Task title" rules={[{ required: true, whitespace: true }]}><Input maxLength={160} /></Form.Item>
        <Form.Item name="description" label="Description"><Input.TextArea rows={3} maxLength={3000} /></Form.Item>
        <Form.Item name="priority" label="Priority" rules={[{ required: true }]}><Select options={priorities.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></Form.Item>
        <Form.Item name="category" label="Category"><Input maxLength={60} /></Form.Item>
        <Form.Item name="dueAt" label="Due date"><DatePicker style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="reminderAt" label="Reminder"><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
        <Form.List name="links">{(fields, { add, remove }) => <><Typography.Text strong>Links</Typography.Text>{fields.map(({ key, name, ...rest }) => <Space key={key} align="baseline"><Form.Item {...rest} name={[name, "url"]} rules={[{ required: true }, { type: "url" }]}><Input placeholder="https://example.com" /></Form.Item><Form.Item {...rest} name={[name, "label"]}><Input placeholder="Label" /></Form.Item><Button danger type="text" onClick={() => remove(name)} icon={<DeleteOutlined />} /></Space>)}<Button type="dashed" onClick={() => add()} block>Add link</Button></>}</Form.List>
      </Form>
    </Modal>
  </Space>;
}

function CardLike({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}