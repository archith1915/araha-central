import { Card, Empty, Typography, Space } from "antd";

export function ModulePage({ title, description }: { title: string; description: string }) {
  return <Space direction="vertical" size="large" style={{ width: "100%" }}>
    <div><Typography.Title level={2}>{title}</Typography.Title><Typography.Text type="secondary">{description}</Typography.Text></div>
    <Card><Empty description="This module is planned and has not been implemented yet." /></Card>
  </Space>;
}