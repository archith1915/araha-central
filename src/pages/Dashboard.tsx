import { useEffect, useState } from "react";
import { Button, Card, Col, Empty, Row, Space, Spin, Statistic, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";
import { listTasks } from "../lib/tasks";
import { listCalendarEvents } from "../lib/calendar";
import { listReminders } from "../lib/reminders";

type Counts = { tasks: number; events: number; reminders: number };

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [counts, setCounts] = useState<Counts>({ tasks: 0, events: 0, reminders: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    Promise.all([listTasks(user.uid), listCalendarEvents(user.uid), listReminders(user.uid)])
      .then(([tasks, events, reminders]) => {
        if (active) setCounts({
          tasks: tasks.filter((task) => task.status !== "completed").length,
          events: events.length,
          reminders: reminders.filter((reminder) => reminder.status === "active").length
        });
      })
      .catch(() => { if (active) setError("Some workspace data could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  return (
    <Space direction="vertical">
      <Typography.Title level={2}>Overview</Typography.Title>
      <Typography.Text type="secondary">{date}</Typography.Text>
      {error && <Typography.Text type="danger">{error}</Typography.Text>}
      {loading ? <Spin /> : (
        <Row>
          <Col xs={24} sm={12} xl={8}><Card><Statistic title="Open tasks" value={counts.tasks} /><Button type="link" onClick={() => navigate("/tasks")}>View tasks</Button></Card></Col>
          <Col xs={24} sm={12} xl={8}><Card><Statistic title="Calendar events" value={counts.events} /><Button type="link" onClick={() => navigate("/calendar")}>Open calendar</Button></Card></Col>
          <Col xs={24} sm={12} xl={8}><Card><Statistic title="Active reminders" value={counts.reminders} /><Button type="link" onClick={() => navigate("/reminders")}>View reminders</Button></Card></Col>
        </Row>
      )}
      <Card title="Your workspace">
        <Empty description="Your personal workspace is ready." />
      </Card>
    </Space>
  );
}