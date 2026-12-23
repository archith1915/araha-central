import { Card, Empty, Typography } from "antd";

export function ModulePage({ title, description }: { title: string; description: string }) {
  return (
    <Card title={<Typography.Title level={3}>{title}</Typography.Title>}>
      <Typography.Paragraph type="secondary">{description}</Typography.Paragraph>
      <Empty description="This module has not been implemented yet." />
    </Card>
  );
}