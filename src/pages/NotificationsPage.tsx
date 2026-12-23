import { useEffect, useState } from "react";
import { Alert, List, Space, Tag, Typography } from "antd";
import { BellOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";
import { listTasks } from "../lib/tasks";
import { listCalendarEvents } from "../lib/calendar";
import { listReminders } from "../lib/reminders";

type Item = { id: string; title: string; source: string; date: Date };
export function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    Promise.all([listTasks(user.uid), listCalendarEvents(user.uid), listReminders(user.uid)]).then(([tasks, events, reminders]) => {
      const result: Item[] = [];
      tasks.filter((task) => task.reminderAt && task.status !== "completed").forEach((task) => result.push({ id: "task-"+task.id, title: task.title, source: "Task", date: new Date(task.reminderAt!) }));
      events.filter((event) => event.reminderAt).forEach((event) => result.push({ id: "event-"+event.id, title: event.title, source: "Calendar event", date: new Date(event.reminderAt!) }));
      reminders.filter((item) => item.status === "active").forEach((item) => result.push({ id: "reminder-"+item.id, title: item.title, source: "Reminder", date: new Date(item.snoozedUntil || item.dueAt) }));
      setItems(result.filter((item) => !Number.isNaN(item.date.getTime())).sort((a,b) => a.date.getTime()-b.date.getTime()));
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user]);
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <div><Typography.Title level={2}>Notifications</Typography.Title><Typography.Text type="secondary">A consolidated view of saved reminder times.</Typography.Text></div>
    <Alert showIcon icon={<BellOutlined />} type="info" message="Notification delivery is not enabled" description="This centre displays reminder times saved against tasks, calendar events and standalone reminders. Browser and Android push delivery are not currently enabled." />
    <List loading={loading} bordered dataSource={items} locale={{ emptyText: "No reminder times yet" }} renderItem={(item) => <List.Item><List.Item.Meta title={item.title} description={<Space><Tag>{item.source}</Tag>{item.date.toLocaleString("en-IN")}</Space>} /></List.Item>} />
  </Space>;
}