import { Card, Empty, Typography } from "antd";

export function NotificationsPage() {
  return (
    <Card title={<Typography.Title level={3}>Notifications</Typography.Title>}>
      <Typography.Paragraph type="secondary">A central place for reminders and important workspace activity.</Typography.Paragraph>
      <Empty description="No notifications are available yet." />
    </Card>
  );
}