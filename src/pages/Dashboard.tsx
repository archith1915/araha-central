import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Typography, Button, Space, List, Tag, Spin } from "antd";
import { CheckCircleOutlined, CalendarOutlined, BellOutlined, ClockCircleOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";
import { listTasks } from "../lib/tasks";
import { listCalendarEvents } from "../lib/calendar";
import { listReminders } from "../lib/reminders";

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [counts, setCounts] = useState({ tasks: 0, events: 0, reminders: 0 });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    Promise.all([listTasks(user.uid), listCalendarEvents(user.uid), listReminders(user.uid)])
      .then(([tasks, events, reminders]) => setCounts({
        tasks: tasks.filter((task) => task.status !== "completed").length,
        events: events.length,
        reminders: reminders.filter((reminder) => reminder.status === "active").length
      })).finally(() => setLoading(false));
  }, [user]);
  const workspaceModules: [string, string][] = [["Notes","/notes"],["Journal","/journal"],["Subscriptions","/subscriptions"],["Warranties & Records","/warranties"],["Custom Pages","/pages"]];
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <div><Typography.Title level={2}>Overview</Typography.Title><Typography.Text type="secondary">{date}</Typography.Text></div>
    {loading ? <Spin /> : <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} xl={8}><Card><Statistic title="Open tasks" value={counts.tasks} prefix={<CheckCircleOutlined />} /><Button type="link" onClick={() => navigate("/tasks")}>View tasks <ArrowRightOutlined /></Button></Card></Col>
      <Col xs={24} sm={12} xl={8}><Card><Statistic title="Calendar events" value={counts.events} prefix={<CalendarOutlined />} /><Button type="link" onClick={() => navigate("/calendar")}>Open calendar <ArrowRightOutlined /></Button></Card></Col>
      <Col xs={24} sm={12} xl={8}><Card><Statistic title="Active reminders" value={counts.reminders} prefix={<BellOutlined />} /><Button type="link" onClick={() => navigate("/reminders")}>View reminders <ArrowRightOutlined /></Button></Card></Col>
    </Row>}
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12}><Card title="Your workspace"><List dataSource={workspaceModules} renderItem={(item) => <List.Item actions={[<Button type="link" onClick={() => navigate(item[1])}>Open</Button>]}>{item[0]}</List.Item>} /></Card></Col>
      <Col xs={24} lg={12}><Card title="Araha Central"><Typography.Paragraph type="secondary">A private workspace for your tasks, schedule, notes and personal records.</Typography.Paragraph><Tag icon={<ClockCircleOutlined />}>Personal workspace</Tag></Card></Col>
    </Row>
  </Space>;
}