import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  BookOpen, CalendarDays, CheckSquare, CreditCard, Home, Mail,
  Menu, Moon, NotebookPen, PanelsTopLeft, Settings, ShieldCheck,
  Sun, X, Bell
} from "lucide-react";
import { isFirebaseConfigured } from "../lib/firebase";
import { useTheme, type ThemePreference } from "../providers/ThemeProvider";

type AppShellProps = { children: ReactNode };

const primaryLinks = [
  { to: "/", label: "Overview", icon: Home, end: true },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/reminders", label: "Reminders", icon: Bell }
];

const workspaceLinks = [
  { to: "/journal", label: "Journal", icon: NotebookPen },
  { to: "/notes", label: "Notes", icon: BookOpen },
  { to: "/subscriptions", label: "Subscriptions", icon: CreditCard },
  { to: "/warranties", label: "Warranties", icon: ShieldCheck },
  { to: "/pages", label: "Custom pages", icon: PanelsTopLeft },
  { to: "/email", label: "Email", icon: Mail }
];

type LinkItem = { to: string; label: string; icon: typeof Home; end?: boolean };

function SidebarLink({ to, label, icon: Icon, end, onNavigate }: LinkItem & { onNavigate?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onNavigate}
      className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
      <Icon size={18} strokeWidth={1.8} />
      <span>{label}</span>
    </NavLink>
  );
}

const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "sepia", label: "Sepia theme", icon: BookOpen },
  { value: "system", label: "Use system theme", icon: PanelsTopLeft }
];

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { preference, setPreference } = useTheme();
  const closeMobile = () => setMobileOpen(false);

  const themeControl = (
    <div className="theme-control" role="group" aria-label="Appearance">
      {themeOptions.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          className={`icon-button theme-option ${preference === value ? "theme-option-active" : ""}`}
          aria-label={label}
          aria-pressed={preference === value}
          title={label}
          onClick={() => setPreference(value)}
        >
          <Icon size={16} />
        </button>
      ))}
    </div>
  );

  const navigation = (
    <>
      <div className="sidebar-brand">
        <div className="brand-mark">A</div>
        <div><div className="brand-name">araha<span>.</span></div><div className="brand-product">CENTRAL</div></div>
      </div>
      <div className="sidebar-scroll">
        <div className="nav-section-label">PERSONAL</div>
        <nav className="nav-list" aria-label="Main navigation">
          {primaryLinks.map((item) => <SidebarLink key={item.to} {...item} onNavigate={closeMobile} />)}
        </nav>
        <div className="nav-section-label nav-section-spaced">YOUR SPACE</div>
        <nav className="nav-list" aria-label="Workspace navigation">
          {workspaceLinks.map((item) => <SidebarLink key={item.to} {...item} onNavigate={closeMobile} />)}
        </nav>
      </div>
      <div className="sidebar-bottom">
        <SidebarLink to="/settings" label="Settings" icon={Settings} onNavigate={closeMobile} />
        <div className="sidebar-user">
          <div className="avatar">A</div>
          <div className="sidebar-user-copy"><div className="sidebar-user-name">Personal workspace</div><div className="sidebar-user-status">Private account</div></div>
        </div>
        {themeControl}
      </div>
    </>
  );

  return (
    <div className="app-frame">
      <aside className="desktop-sidebar">{navigation}</aside>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMobile} />}
      <aside className={`mobile-sidebar ${mobileOpen ? "mobile-sidebar-open" : ""}`}>
        <button className="mobile-close icon-button" aria-label="Close navigation" onClick={closeMobile}><X size={20} /></button>
        {navigation}
      </aside>
      <div className="main-column">
        <header className="mobile-header">
          <button className="icon-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
          <div className="mobile-brand">araha<span>.</span> <small>CENTRAL</small></div>
          {themeControl}
        </header>
        {!isFirebaseConfigured && <div className="setup-banner"><span className="setup-dot" /><span>Firebase is not connected yet. The application shell is ready; connect Firebase before enabling sign-in and live data.</span></div>}
        <main className="main-content">{children}</main>
        <footer className="app-footer"><span>ARAHA CENTRAL</span><span>YOUR PERSONAL SPACE. ALL IN ONE PLACE.</span></footer>
      </div>
    </div>
  );
}
