import { useState } from "react";
import { Layout, Menu, Typography, Avatar, Dropdown, Button, Grid } from "antd";
import type { MenuProps } from "antd";
import {
  AppstoreOutlined, CheckSquareOutlined, CalendarOutlined, BellOutlined,
  ClockCircleOutlined, BookOutlined, ReadOutlined, CreditCardOutlined,
  SafetyCertificateOutlined, LayoutOutlined, MailOutlined, SettingOutlined,
  LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined
} from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

const { Sider, Header, Content } = Layout;
const { Text } = Typography;
const items = [
  { key: "/", icon: <AppstoreOutlined />, label: "Overview" },
  { key: "/tasks", icon: <CheckSquareOutlined />, label: "Tasks" },
  { key: "/calendar", icon: <CalendarOutlined />, label: "Calendar" },
  { key: "/notifications", icon: <BellOutlined />, label: "Notifications" },
  { key: "/reminders", icon: <ClockCircleOutlined />, label: "Reminders" },
  { type: "group" as const, label: "Personal", children: [
    { key: "/notes", icon: <BookOutlined />, label: "Notes" },
    { key: "/journal", icon: <ReadOutlined />, label: "Journal" }
  ]},
  { type: "group" as const, label: "Manage", children: [
    { key: "/subscriptions", icon: <CreditCardOutlined />, label: "Subscriptions" },
    { key: "/warranties", icon: <SafetyCertificateOutlined />, label: "Warranties & Records" },
    { key: "/pages", icon: <LayoutOutlined />, label: "Custom Pages" },
    { key: "/email", icon: <MailOutlined />, label: "Email" },
    { key: "/settings", icon: <SettingOutlined />, label: "Settings" }
  ]}
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOutUser } = useAuth();
  const screens = Grid.useBreakpoint();
  const mobile = !screens.md;
  const menu: MenuProps["items"] = items;
  const accountItems: MenuProps["items"] = [
    { key: "account", label: user?.email ?? "Account", disabled: true },
    { type: "divider" },
    { key: "signout", icon: <LogoutOutlined />, label: "Sign out" }
  ];
  return <Layout style={{ minHeight: "100vh" }}>
    {(!mobile || mobileOpen) && <Sider
      collapsible={!mobile}
      collapsed={mobile ? false : collapsed}
      onCollapse={setCollapsed}
      width={248}
      breakpoint="md"
      theme="light"
      style={mobile ? { position: "fixed", zIndex: 20, height: "100vh" } : undefined}
    >
      <div style={{ height: 64, display: "flex", alignItems: "center", padding: "0 20px", gap: 12 }}>
        <Avatar shape="square" style={{ background: "#737b4c" }}>A</Avatar>
        {!collapsed && <Text strong>araha.central</Text>}
        {mobile && <Button type="text" icon={<MenuFoldOutlined />} onClick={() => setMobileOpen(false)} />}
      </div>
      <Menu mode="inline" selectedKeys={[location.pathname]} items={menu} onClick={({ key }) => { navigate(key); setMobileOpen(false); }} />
    </Sider>}
    <Layout>
      <Header style={{ background: "#fff", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #f0f0f0" }}>
        <Button type="text" icon={mobile ? <MenuUnfoldOutlined /> : <AppstoreOutlined />} onClick={() => mobile ? setMobileOpen(true) : setCollapsed(!collapsed)} />
        <Dropdown menu={{ items: accountItems, onClick: ({ key }) => { if (key === "signout") void signOutUser(); } }} placement="bottomRight">
          <Button type="text"><Avatar size="small">{(user?.email ?? "A").charAt(0).toUpperCase()}</Avatar> {user?.email}</Button>
        </Dropdown>
      </Header>
      <Content style={{ margin: mobile ? 16 : 28, minWidth: 0 }}>
        {children}
      </Content>
    </Layout>
  </Layout>;
}