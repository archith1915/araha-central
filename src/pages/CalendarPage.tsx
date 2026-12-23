import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Calendar, DatePicker, Descriptions, Form, Input, List, Modal, Popconfirm, Select, Space, Tag, Typography, message } from "antd";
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

const recurrenceOptions = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" }
];

function nextOccurrence(event: CalendarEvent, date: Dayjs): Dayjs | null {
  const recurrence = event.recurrence;
  if (!recurrence) return null;
  const interval = Math.max(1, recurrence.interval || 1);
  const next = date.add(interval, recurrence.frequency);
  if (recurrence.until && next.format("YYYY-MM-DD") > recurrence.until) return null;
  return next;
}

export function CalendarPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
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
    () => events.filter((event) => dayjs(event.startAt).isSame(selectedDate, "day")),
    [events, selectedDate]
  );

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
    const matches = events.filter((event) => dayjs(event.startAt).isSame(date, "day"));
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
      <CardWithCalendar
        loading={loading}
        selectedDate={selectedDate}
        onSelect={onSelect}
        cellRender={cellRender}
        onCreate={() => openCreate()}
      />
      <CardWithEvents
        date={selectedDate}
        events={selectedEvents}
        onView={setSelectedEvent}
        onEdit={openEdit}
        onDelete={(event) => void removeEvent(event)}
      />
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
          <Form.Item name="allDay" label="All day" valuePropName="checked"><Select options={[{ value: true, label: "Yes" }, { value: false, label: "No" }]} /></Form.Item>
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
      <Modal title="Event details" open={Boolean(selectedEvent)} onCancel={() => setSelectedEvent(null)} footer={[
        <Button key="close" onClick={() => setSelectedEvent(null)}>Close</Button>,
        <Button key="edit" icon={<EditOutlined />} onClick={() => selectedEvent && openEdit(selectedEvent)}>Edit</Button>,
        <Popconfirm key="delete" title="Delete this event and its recurring series?" onConfirm={() => selectedEvent && void removeEvent(selectedEvent)}>
          <Button danger icon={<DeleteOutlined />}>Delete</Button>
        </Popconfirm>
      ]}>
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

function CardWithCalendar(props: {
  loading: boolean;
  selectedDate: Dayjs;
  onSelect: CalendarProps<Dayjs>["onSelect"];
  cellRender: CalendarProps<Dayjs>["cellRender"];
  onCreate: () => void;
}) {
  return (
    <Card title="Month" extra={<Button type="primary" icon={<PlusOutlined />} onClick={props.onCreate}>New event</Button>}>
      <SpinIfLoading loading={props.loading}>
        <Calendar value={props.selectedDate} onSelect={props.onSelect} cellRender={props.cellRender} />
      </SpinIfLoading>
    </Card>
  );
}

function SpinIfLoading({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return loading ? <Alert type="info" message="Loading calendar events…" /> : <>{children}</>;
}

function CardWithEvents(props: {
  date: Dayjs;
  events: CalendarEvent[];
  onView: (event: CalendarEvent) => void;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (event: CalendarEvent) => void;
}) {
  return (
    <Card title={props.date.format("dddd, D MMMM YYYY")}>
      {props.events.length === 0 ? (
        <Typography.Text type="secondary">No events scheduled for this day.</Typography.Text>
      ) : (
        <List
          dataSource={props.events}
          renderItem={(event) => (
            <List.Item actions={[
              <Button key="view" type="link" onClick={() => props.onView(event)}>View</Button>,
              <Button key="edit" type="link" onClick={() => props.onEdit(event)}>Edit</Button>,
              <Popconfirm key="delete" title="Delete this event?" onConfirm={() => props.onDelete(event)}>
                <Button danger type="link">Delete</Button>
              </Popconfirm>
            ]}>
              <List.Item.Meta
                title={event.title}
                description={`${dayjs(event.startAt).format("h:mm A")} – ${dayjs(event.endAt).format("h:mm A")}${event.location ? ` · ${event.location}` : ""}`}
              />
            </List.Item>
          )}
        />
      )}
    </Card>
  );
}