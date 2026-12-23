import type { ReactNode } from "react";
import { AppstoreOutlined, BellOutlined, BookOutlined, CalendarOutlined, CheckSquareOutlined, CreditCardOutlined, HomeOutlined, MailOutlined, SafetyCertificateOutlined, SettingOutlined } from "@ant-design/icons";
import { Avatar, Button, Layout, Menu, Space, Typography } from "antd";
import type { MenuProps } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const { Header, Sider, Content } = Layout;

const menuItems: MenuProps["items"] = [
  { key: "/", icon: <HomeOutlined />, label: "Overview" },
  { key: "/tasks", icon: <CheckSquareOutlined />, label: "Tasks" },
  { key: "/calendar", icon: <CalendarOutlined />, label: "Calendar" },
  { key: "/reminders", icon: <BellOutlined />, label: "Reminders" },
  { type: "divider" },
  { key: "/notes", icon: <BookOutlined />, label: "Notes" },
  { key: "/journal", icon: <BookOutlined />, label: "Journal" },
  { key: "/subscriptions", icon: <CreditCardOutlined />, label: "Subscriptions" },
  { key: "/warranties", icon: <SafetyCertificateOutlined />, label: "Warranties & Records" },
  { key: "/pages", icon: <AppstoreOutlined />, label: "Custom Pages" },
  { key: "/email", icon: <MailOutlined />, label: "Email" },
  { type: "divider" },
  { key: "/notifications", icon: <BellOutlined />, label: "Notifications" },
  { key: "/settings", icon: <SettingOutlined />, label: "Settings" }
];

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOutUser } = useAuth();
  const selectedKey = menuItems?.some((item) => item && "key" in item && item.key === location.pathname)
    ? location.pathname
    : "/";

  return (
    <Layout>
      <Sider breakpoint="lg" collapsedWidth={0} collapsible>
        <Typography.Title level={4} style={{ color: "white" }}>Araha Central</Typography.Title>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header>
          <Space>
            <Typography.Title level={4}>Araha Central</Typography.Title>
          </Space>
          <Space>
            <Typography.Text>{user?.email}</Typography.Text>
            <Avatar>{user?.email?.slice(0, 1).toUpperCase() ?? "A"}</Avatar>
            <Button onClick={() => void signOutUser()}>Sign out</Button>
          </Space>
        </Header>
        <Content>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}