import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Calendar, Card, Checkbox, DatePicker, Descriptions, Form, Input, List, Modal, Popconfirm, Segmented, Select, Space, Tag, Typography, message } from "antd";
import type { CalendarProps } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, updateCalendarEvent, type CalendarEvent, type CalendarEventInput, type RecurrenceFrequency } from "../lib/calendar";

type EventFormValues = {
  title: string;
  description?: string;
  location?: string;
  startAt: Dayjs;
  endAt: Dayjs;
  allDay?: boolean;
  frequency: "none" | RecurrenceFrequency;
  interval?: number;
  until?: Dayjs | null;
};

function occursOn(event: CalendarEvent, date: Dayjs): boolean {
  const recurrence = event.recurrence;
  const start = dayjs(event.startAt);
  if (!recurrence) return start.isSame(date, "day");
  if (date.isBefore(start, "day")) return false;
  if (recurrence.until && date.format("YYYY-MM-DD") > recurrence.until) return false;
  const interval = Math.max(1, recurrence.interval || 1);
  if (recurrence.frequency === "daily") return date.startOf("day").diff(start.startOf("day"), "day") % interval === 0;
  if (recurrence.frequency === "weekly") {
    const weeks = date.startOf("week").diff(start.startOf("week"), "week");
    return weeks >= 0 && weeks % interval === 0 && date.day() === start.day();
  }
  if (recurrence.frequency === "monthly") {
    const months = (date.year() - start.year()) * 12 + date.month() - start.month();
    return months >= 0 && months % interval === 0 && date.date() === start.date();
  }
  const years = date.year() - start.year();
  return years >= 0 && years % interval === 0 && date.month() === start.month() && date.date() === start.date();
}

const recurrenceOptions = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" }
];

export function CalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [view, setView] = useState<"month" | "agenda">("month");
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form] = Form.useForm<EventFormValues>();

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      setEvents(await listCalendarEvents(user.uid));
    } catch {
      setError("Calendar events could not be loaded. Check your connection and Firestore access.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void refresh(); }, [refresh]);

  const selectedEvents = useMemo(
    () => events.filter((event) => occursOn(event, selectedDate)),
    [events, selectedDate]
  );

  const agendaOccurrences = useMemo(() => {
    const occurrences: { event: CalendarEvent; date: Dayjs }[] = [];
    const firstDay = selectedDate.startOf("month");
    for (let index = 0; index < selectedDate.daysInMonth(); index += 1) {
      const date = firstDay.add(index, "day");
      for (const event of events) {
        if (occursOn(event, date)) occurrences.push({ event, date });
      }
    }
    return occurrences;
  }, [events, selectedDate]);

  function openCreate(date = selectedDate) {
    setEditing(null);
    setSelectedEvent(null);
    form.resetFields();
    form.setFieldsValue({
      startAt: date.hour(9).minute(0),
      endAt: date.hour(10).minute(0),
      frequency: "none",
      interval: 1,
      allDay: false
    });
    setOpen(true);
  }

  function openEdit(event: CalendarEvent) {
    setEditing(event);
    setSelectedEvent(null);
    form.setFieldsValue({
      title: event.title,
      description: event.description,
      location: event.location,
      startAt: dayjs(event.startAt),
      endAt: dayjs(event.endAt),
      allDay: event.allDay,
      frequency: event.recurrence?.frequency ?? "none",
      interval: event.recurrence?.interval ?? 1,
      until: event.recurrence?.until ? dayjs(event.recurrence.until) : null
    });
    setOpen(true);
  }

  async function submit(values: EventFormValues) {
    if (!user) return;
    if (!values.startAt || !values.endAt || !values.endAt.isAfter(values.startAt)) {
      message.error("The end must be later than the start.");
      return;
    }
    const recurrence = values.frequency === "none" ? null : {
      frequency: values.frequency,
      interval: Math.max(1, values.interval ?? 1),
      until: values.until?.format("YYYY-MM-DD") ?? null
    };
    const input: CalendarEventInput = {
      title: values.title.trim(),
      description: values.description?.trim() ?? "",
      location: values.location?.trim() ?? "",
      startAt: values.startAt.toISOString(),
      endAt: values.endAt.toISOString(),
      allDay: Boolean(values.allDay),
      recurrence
    };
    try {
      if (editing) {
        await updateCalendarEvent(user.uid, editing.id, input);
        message.success("Event updated");
      } else {
        await createCalendarEvent(user.uid, input);
        message.success("Event created");
      }
      setOpen(false);
      setEditing(null);
      form.resetFields();
      await refresh();
    } catch {
      message.error("The event could not be saved.");
    }
  }

  async function removeEvent(event: CalendarEvent) {
    if (!user) return;
    try {
      await deleteCalendarEvent(user.uid, event.id);
      setSelectedEvent(null);
      await refresh();
      message.success("Event deleted");
    } catch {
      message.error("The event could not be deleted.");
    }
  }

  const cellRender: CalendarProps<Dayjs>["cellRender"] = (date, info) => {
    if (info.type !== "date") return null;
    const matches = events.filter((event) => occursOn(event, date));
    return (
      <Space direction="vertical">
        {matches.slice(0, 2).map((event) => <Badge key={event.id} status="processing" text={event.title} />)}
        {matches.length > 2 && <Typography.Text type="secondary">+{matches.length - 2} more</Typography.Text>}
      </Space>
    );
  };

  const onSelect: CalendarProps<Dayjs>["onSelect"] = (date) => setSelectedDate(date);

  return (
    <Space direction="vertical">
      <Typography.Title level={2}>Calendar</Typography.Title>
      <Typography.Paragraph type="secondary">Your schedule, appointments and recurring events.</Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} />}
      <Card title="Calendar" extra={
        <Space>
          <Segmented value={view} onChange={(value) => setView(value as "month" | "agenda")} options={[{ label: "Month", value: "month" }, { label: "Agenda", value: "agenda" }]} />
          <DatePicker picker="month" value={selectedDate} onChange={(date) => date && setSelectedDate(date)} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>New event</Button>
        </Space>
      }>
        {loading ? <Alert type="info" message="Loading calendar events…" /> : view === "month" ? (
          <Calendar value={selectedDate} onSelect={onSelect} onPanelChange={(date) => setSelectedDate(date)} cellRender={cellRender} />
        ) : (
          <List
            dataSource={agendaOccurrences}
            locale={{ emptyText: "No events scheduled this month." }}
            renderItem={({ event, date }) => (
              <List.Item actions={[
                <Button key="view" type="link" onClick={() => setSelectedEvent(event)}>View</Button>,
                <Button key="edit" type="link" onClick={() => openEdit(event)}>Edit</Button>
              ]}>
                <List.Item.Meta
                  title={event.title}
                  description={`${date.format("ddd, D MMM")} · ${event.allDay ? "All day" : dayjs(event.startAt).format("h:mm A")}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
      <Card title={selectedDate.format("dddd, D MMMM YYYY")}>
        {selectedEvents.length === 0 ? (
          <Typography.Text type="secondary">No events scheduled for this day.</Typography.Text>
        ) : (
          <List
            dataSource={selectedEvents}
            renderItem={(event) => (
              <List.Item actions={[
                <Button key="view" type="link" onClick={() => setSelectedEvent(event)}>View</Button>,
                <Button key="edit" type="link" onClick={() => openEdit(event)}>Edit</Button>,
                <Popconfirm key="delete" title="Delete this event and its recurring series?" onConfirm={() => void removeEvent(event)}>
                  <Button danger type="link">Delete</Button>
                </Popconfirm>
              ]}>
                <List.Item.Meta
                  title={event.title}
                  description={`${event.allDay ? "All day" : `${dayjs(event.startAt).format("h:mm A")} – ${dayjs(event.endAt).format("h:mm A")}`}${event.location ? ` · ${event.location}` : ""}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
      <Modal
        title={editing ? "Edit event" : "Create event"}
        open={open}
        onCancel={() => { setOpen(false); setEditing(null); form.resetFields(); }}
        onOk={() => form.submit()}
        okText={editing ? "Save changes" : "Create event"}
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="title" label="Event title" rules={[{ required: true, whitespace: true }]}><Input maxLength={160} /></Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="location" label="Location"><Input /></Form.Item>
          <Form.Item name="allDay" valuePropName="checked"><Checkbox>All day event</Checkbox></Form.Item>
          <Form.Item name="startAt" label="Starts" rules={[{ required: true }]}><DatePicker showTime /></Form.Item>
          <Form.Item name="endAt" label="Ends" rules={[{ required: true }]}><DatePicker showTime /></Form.Item>
          <Form.Item name="frequency" label="Repeat"><Select options={recurrenceOptions} /></Form.Item>
          <Form.Item noStyle shouldUpdate={(previous, current) => previous.frequency !== current.frequency}>
            {({ getFieldValue }) => getFieldValue("frequency") !== "none" ? (
              <>
                <Form.Item name="interval" label="Repeat every"><Select options={[1, 2, 3, 4, 5, 6, 7, 14, 30].map((value) => ({ value, label: value }))} /></Form.Item>
                <Form.Item name="until" label="Repeat until"><DatePicker /></Form.Item>
              </>
            ) : null}
          </Form.Item>
        </Form>
      </Modal>
      <Modal
        title="Event details"
        open={Boolean(selectedEvent)}
        onCancel={() => setSelectedEvent(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedEvent(null)}>Close</Button>,
          <Button key="edit" icon={<EditOutlined />} onClick={() => selectedEvent && openEdit(selectedEvent)}>Edit</Button>,
          <Popconfirm key="delete" title="Delete this event and its recurring series?" onConfirm={() => selectedEvent && void removeEvent(selectedEvent)}>
            <Button danger icon={<DeleteOutlined />}>Delete</Button>
          </Popconfirm>
        ]}
      >
        {selectedEvent && (
          <Descriptions column={1}>
            <Descriptions.Item label="Title">{selectedEvent.title}</Descriptions.Item>
            <Descriptions.Item label="Starts">{dayjs(selectedEvent.startAt).format("dddd, D MMMM YYYY, h:mm A")}</Descriptions.Item>
            <Descriptions.Item label="Ends">{dayjs(selectedEvent.endAt).format("dddd, D MMMM YYYY, h:mm A")}</Descriptions.Item>
            <Descriptions.Item label="Location">{selectedEvent.location || "—"}</Descriptions.Item>
            <Descriptions.Item label="Description">{selectedEvent.description || "—"}</Descriptions.Item>
            <Descriptions.Item label="Repeat">{selectedEvent.recurrence ? <Tag>{selectedEvent.recurrence.frequency}</Tag> : "Does not repeat"}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </Space>
  );
}