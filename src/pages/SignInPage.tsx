import { useState } from "react";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";

type SignInValues = { email: string; password: string };

export function SignInPage() {
  const { signIn } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(values: SignInValues) {
    setBusy(true);
    setError("");
    try {
      await signIn(values.email.trim(), values.password);
    } catch {
      setError("Sign-in failed. Check your email and password, and confirm Email/Password is enabled in Firebase Authentication.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={<Typography.Title level={3}>Araha Central</Typography.Title>}>
      <Typography.Title level={4}>Welcome back</Typography.Title>
      <Typography.Paragraph type="secondary">Sign in to your private workspace.</Typography.Paragraph>
      {error && <Alert type="error" showIcon message={error} />}
      <Form layout="vertical" onFinish={submit}>
        <Form.Item name="email" label="Email address" rules={[{ required: true }, { type: "email" }]}>
          <Input prefix={<MailOutlined />} autoComplete="username" />
        </Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true }]}>
          <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={busy} block>Sign in</Button>
      </Form>
      <Typography.Text type="secondary">Access is invitation-only. Account creation is disabled.</Typography.Text>
    </Card>
  );
}