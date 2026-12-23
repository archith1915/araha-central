import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, DatePicker, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography, message } from "antd";
import type { TableProps } from "antd";
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs, type ManipulateType } from "dayjs";
import { useAuth } from "../providers/AuthProvider";
import { completeReminder, createReminder, listReminders, reopenReminder, removeReminder, snoozeReminder, updateReminder, advanceReminder, type ReminderFrequency, type ReminderInput, type ReminderRecord } from "../lib/reminders";

type ReminderFormValues = {
  title: string;
  notes?: string;
  dueAt: Dayjs;
  frequency: ReminderFrequency;
  interval?: number;
  repeatUntil?: Dayjs | null;
};

const frequencyOptions = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" }
];

function nextDue(reminder: ReminderRecord): string | null {
  if (reminder.frequency === "none") return null;
  const interval = Math.max(1, reminder.interval || 1);
  const units: Record<Exclude<ReminderFrequency, "none">, ManipulateType> = { daily: "day", weekly: "week", monthly: "month", yearly: "year" };
  const next = dayjs(reminder.dueAt).add(interval, units[reminder.frequency]);
  if (reminder.repeatUntil && next.format("YYYY-MM-DD") > reminder.repeatUntil) return null;
  return next.toISOString();
}

export function RemindersPage() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<ReminderFormValues>();

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      setReminders(await listReminders(user.uid));
    } catch {
      setError("Reminders could not be loaded. Check your connection and Firestore access.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void refresh(); }, [refresh]);

  const visible = useMemo(() => reminders.filter((item) => {
    const matchesSearch = [item.title, item.notes].join(" ").toLowerCase().includes(search.trim().toLowerCase());
    return matchesSearch && (statusFilter === "all" || item.status === statusFilter);
  }), [reminders, search, statusFilter]);

  function startCreate() {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ frequency: "none", interval: 1, dueAt: dayjs() });
    setOpen(true);
  }

  function startEdit(item: ReminderRecord) {
    setEditing(item);
    form.setFieldsValue({
      title: item.title,
      notes: item.notes,
      dueAt: dayjs(item.dueAt),
      frequency: item.frequency,
      interval: item.interval,
      repeatUntil: item.repeatUntil ? dayjs(item.repeatUntil) : null
    });
    setOpen(true);
  }

  async function submit(values: ReminderFormValues) {
    if (!user) return;
    setSaving(true);
    const input: ReminderInput = {
      title: values.title.trim(),
      notes: values.notes?.trim() ?? "",
      dueAt: values.dueAt.toISOString(),
      frequency: values.frequency,
      interval: Math.max(1, values.interval ?? 1),
      repeatUntil: values.repeatUntil?.format("YYYY-MM-DD") ?? ""
    };
    try {
      if (editing) {
        await updateReminder(user.uid, editing.id, input);
        message.success("Reminder updated");
      } else {
        await createReminder(user.uid, input);
        message.success("Reminder created");
      }
      setOpen(false);
      setEditing(null);
      form.resetFields();
      await refresh();
    } catch {
      message.error("Reminder could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function markComplete(item: ReminderRecord) {
    if (!user) return;
    try {
      const next = nextDue(item);
      if (next) await advanceReminder(user.uid, item.id, next);
      else await completeReminder(user.uid, item.id);
      await refresh();
      message.success(next ? "Next occurrence scheduled" : "Reminder completed");
    } catch {
      message.error("Reminder could not be completed.");
    }
  }

  async function snooze(item: ReminderRecord, hours: number) {
    if (!user) return;
    try {
      await snoozeReminder(user.uid, item.id, dayjs().add(hours, "hour").toISOString());
      await refresh();
      message.success(`Reminder snoozed for ${hours} hour(s)`);
    } catch {
      message.error("Reminder could not be snoozed.");
    }
  }

  async function reopen(item: ReminderRecord) {
    if (!user) return;
    try {
      await reopenReminder(user.uid, item.id);
      await refresh();
    } catch {
      message.error("Reminder could not be reopened.");
    }
  }

  async function remove(item: ReminderRecord) {
    if (!user) return;
    try {
      await removeReminder(user.uid, item.id);
      await refresh();
      message.success("Reminder deleted");
    } catch {
      message.error("Reminder could not be deleted.");
    }
  }

  const columns: TableProps<ReminderRecord>["columns"] = [
    {
      title: "Reminder",
      dataIndex: "title",
      key: "title",
      render: (value: string, item) => (
        <Space direction="vertical">
          <Typography.Text strong>{value}</Typography.Text>
          {item.notes && <Typography.Text type="secondary">{item.notes}</Typography.Text>}
        </Space>
      )
    },
    { title: "Due", dataIndex: "dueAt", key: "dueAt", render: (value: string, item) => dayjs(item.snoozedUntil || value).format("D MMM YYYY, h:mm A") },
    { title: "Repeat", dataIndex: "frequency", key: "frequency", render: (value: string, item) => <Tag>{value === "none" ? "Does not repeat" : `Every ${item.interval || 1} ${value}`}</Tag> },
    { title: "Status", dataIndex: "status", key: "status", render: (value: string) => <Tag color={value === "active" ? "processing" : "default"}>{value}</Tag> },
    {
      title: "Actions",
      key: "actions",
      render: (_, item) => (
        <Space wrap>
          {item.status === "active" ? (
            <>
              <Button size="small" onClick={() => void markComplete(item)}>Complete</Button>
              <Button size="small" onClick={() => void snooze(item, 1)}>Snooze 1h</Button>
              <Button size="small" onClick={() => void snooze(item, 24)}>Snooze 1d</Button>
            </>
          ) : <Button size="small" onClick={() => void reopen(item)}>Reopen</Button>}
          <Button size="small" icon={<EditOutlined />} onClick={() => startEdit(item)} aria-label="Edit reminder" />
          <Popconfirm title="Delete this reminder?" onConfirm={() => void remove(item)}>
            <Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete reminder" />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <Space direction="vertical">
      <Typography.Title level={2}>Reminders</Typography.Title>
      <Typography.Paragraph type="secondary">Standalone reminders and recurring follow-ups.</Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} />}
      <Card>
        <Space wrap>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Search reminders" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "completed", label: "Completed" }]} />
          <Button type="primary" icon={<PlusOutlined />} onClick={startCreate}>New reminder</Button>
        </Space>
        <Table rowKey="id" columns={columns} dataSource={visible} loading={loading} pagination={{ pageSize: 10, showSizeChanger: true }} />
      </Card>
      <Modal
        title={editing ? "Edit reminder" : "Create reminder"}
        open={open}
        onCancel={() => { setOpen(false); setEditing(null); form.resetFields(); }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText={editing ? "Save changes" : "Create reminder"}
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="title" label="Title" rules={[{ required: true, whitespace: true }]}><Input maxLength={160} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="dueAt" label="Date and time" rules={[{ required: true }]}><DatePicker showTime /></Form.Item>
          <Form.Item name="frequency" label="Repeat"><Select options={frequencyOptions} /></Form.Item>
          <Form.Item noStyle shouldUpdate={(previous, current) => previous.frequency !== current.frequency}>
            {({ getFieldValue }) => getFieldValue("frequency") !== "none" ? (
              <>
                <Form.Item name="interval" label="Repeat every"><Select options={[1, 2, 3, 4, 5, 6, 7, 14, 30].map((value) => ({ value, label: value }))} /></Form.Item>
                <Form.Item name="repeatUntil" label="Repeat until"><DatePicker /></Form.Item>
              </>
            ) : null}
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}