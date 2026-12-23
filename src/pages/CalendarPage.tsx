import { useEffect, useState } from "react";
import { Alert, Badge, Button, Calendar, DatePicker, Form, Input, Modal, Select, Space, Typography, message } from "antd";
import type { CalendarProps } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { PlusOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, type CalendarEvent } from "../lib/calendar";

export function CalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selected, setSelected] = useState<Dayjs>(dayjs());
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  async function refresh() { if (!user) return; setLoading(true); try { setEvents(await listCalendarEvents(user.uid)); } catch { message.error("Calendar could not be loaded."); } finally { setLoading(false); } }
  useEffect(() => { void refresh(); }, [user]);
  const dateCellRender = (value: Dayjs) => {
    const matches = events.filter((event) => dayjs(event.startAt).isSame(value, "day"));
    return <ul>{matches.slice(0, 3).map((event) => <li key={event.id}><Badge status="processing" text={event.title} /></li>)}</ul>;
  };
  const onSelect: CalendarProps<Dayjs>["onSelect"] = (value) => setSelected(value);
  async function submit(values: { title: string; description?: string; location?: string; startAt: Dayjs; endAt?: Dayjs; recurrence?: string }) {
    if (!user) return;
    try {
      await createCalendarEvent(user.uid, {
        title: values.title.trim(), description: values.description ?? "", location: values.location ?? "",
        startAt: values.startAt.toISOString(), endAt: (values.endAt ?? values.startAt.add(1, "hour")).toISOString(),
        allDay: false, reminderAt: "", recurrence: values.recurrence && values.recurrence !== "none" ? { frequency: values.recurrence as "daily" | "weekly" | "monthly" | "yearly", interval: 1, until: null } : null
      });
      setOpen(false); form.resetFields(); await refresh(); message.success("Event created");
    } catch { message.error("Event could not be saved."); }
  }
  const selectedEvents = events.filter((event) => dayjs(event.startAt).isSame(selected, "day"));
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <Space style={{ width: "100%", justifyContent: "space-between" }} wrap><div><Typography.Title level={2}>Calendar</Typography.Title><Typography.Text type="secondary">Your schedule and recurring events.</Typography.Text></div><Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>New event</Button></Space>
    {loading && <Alert type="info" message="Loading calendar events…" />}
    <Calendar value={selected} onSelect={onSelect} cellRender={(date, info) => info.type === "date" ? dateCellRender(date) : null} />
    <Typography.Title level={4}>{selected.format("dddd, D MMMM YYYY")}</Typography.Title>
    {selectedEvents.length ? selectedEvents.map((event) => <Alert key={event.id} type="info" showIcon message={event.title} description={event.location || event.description || dayjs(event.startAt).format("h:mm A")} action={<Button danger type="text" onClick={async () => { if (user) { await deleteCalendarEvent(user.uid, event.id); await refresh(); } }}>Delete</Button>} />) : <Typography.Text type="secondary">No events for this day.</Typography.Text>}
    <Modal title="Create calendar event" open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} okText="Save event">
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item name="title" label="Event title" rules={[{ required: true }]}><Input /></Form.Item>
        <Form.Item name="description" label="Description"><Input.TextArea rows={2} /></Form.Item>
        <Form.Item name="location" label="Location"><Input /></Form.Item>
        <Form.Item name="startAt" label="Starts" rules={[{ required: true }]}><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="endAt" label="Ends"><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
        <Form.Item name="recurrence" label="Repeat"><Select options={[{ value: "none", label: "Does not repeat" }, ...["daily","weekly","monthly","yearly"].map((value) => ({ value, label: (value.charAt(0).toUpperCase() || "")+value.slice(1) }))]} /></Form.Item>
      </Form>
    </Modal>
  </Space>;
}