import { useState } from "react";
import { Button, Card, Form, Input, Typography, Alert, Space } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { useAuth } from "../providers/AuthProvider";

export function SignInPage() {
  const { signIn } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(values: { email: string; password: string }) {
    setBusy(true); setError("");
    try { await signIn(values.email.trim(), values.password); }
    catch { setError("Sign-in failed. Check your email and password, and confirm Email/Password is enabled in Firebase Authentication."); }
    finally { setBusy(false); }
  }
  return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
    <Card style={{ width: "100%", maxWidth: 400 }}>
      <Space direction="vertical" size="large" style={{ width: "100%" }}>
        <Space><Typography.Title level={4} style={{ margin: 0 }}>Araha Central</Typography.Title></Space>
        <div><Typography.Title level={3}>Welcome back</Typography.Title><Typography.Text type="secondary">Sign in to your private workspace.</Typography.Text></div>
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
      </Space>
    </Card>
  </div>;
}