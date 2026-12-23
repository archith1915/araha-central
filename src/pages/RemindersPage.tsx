import { useEffect, useState } from "react";
import { Alert, Button, DatePicker, Form, Input, Modal, Select, Space, Table, Tag, Typography, Popconfirm, message } from "antd";
import type { TableProps } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";
import { completeReminder, createReminder, listReminders, removeReminder, snoozeReminder, type ReminderRecord } from "../lib/reminders";

export function RemindersPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ReminderRecord[]>([]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  async function refresh() { if (!user) return; setLoading(true); try { setItems(await listReminders(user.uid)); } catch { message.error("Reminders could not be loaded."); } finally { setLoading(false); } }
  useEffect(() => { void refresh(); }, [user]);
  async function submit(values: { title: string; notes?: string; dueAt: Dayjs; frequency: string }) {
    if (!user) return;
    try {
      await createReminder(user.uid, { title: values.title, notes: values.notes ?? "", dueAt: values.dueAt.toISOString(), frequency: values.frequency as ReminderRecord["frequency"], interval: 1, repeatUntil: "" });
      setOpen(false); form.resetFields(); await refresh(); message.success("Reminder created");
    } catch { message.error("Reminder could not be saved."); }
  }
  const columns: TableProps<ReminderRecord>["columns"] = [
    { title: "Reminder", dataIndex: "title", render: (value: string, item) => <Space direction="vertical" size={0}><Typography.Text strong>{value}</Typography.Text><Typography.Text type="secondary">{item.notes}</Typography.Text></Space> },
    { title: "Due", dataIndex: "dueAt", render: (value: string) => dayjs(value).format("D MMM YYYY, h:mm A") },
    { title: "Repeat", dataIndex: "frequency", render: (value: string) => <Tag>{value}</Tag> },
    { title: "Status", dataIndex: "status", render: (value: string) => <Tag color={value === "active" ? "green" : "default"}>{value}</Tag> },
    { title: "Actions", render: (_, item) => <Space><Button size="small" onClick={async () => { if (user) { await completeReminder(user.uid, item.id); await refresh(); } }}>Complete</Button><Button size="small" onClick={async () => { if (user) { await snoozeReminder(user.uid, item.id, dayjs().add(1, "hour").toISOString()); await refresh(); } }}>Snooze 1h</Button><Popconfirm title="Delete reminder?" onConfirm={async () => { if (user) { await removeReminder(user.uid, item.id); await refresh(); } }}><Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm></Space> }
  ];
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <Space style={{ width: "100%", justifyContent: "space-between" }} wrap><div><Typography.Title level={2}>Reminders</Typography.Title><Typography.Text type="secondary">Standalone reminders and recurring follow-ups.</Typography.Text></div><Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>New reminder</Button></Space>
    <Table rowKey="id" columns={columns} dataSource={items} loading={loading} />
    <Modal title="Create reminder" open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()}>
      <Form form={form} layout="vertical" initialValues={{ frequency: "none" }} onFinish={submit}>
        <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input /></Form.Item>
        <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
        <Form.Item name="dueAt" label="Date and time" rules={[{ required: true }]}><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="frequency" label="Repeat"><Select options={["none","daily","weekly","monthly","yearly"].map((value) => ({ value, label: value }))} /></Form.Item>
      </Form>
    </Modal>
  </Space>;
}