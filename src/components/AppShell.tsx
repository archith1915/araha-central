import { useEffect, useMemo, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen, CalendarDays, CheckSquare, CreditCard, Home, Mail,
  Menu, Moon, NotebookPen, PanelsTopLeft, Search, Settings, ShieldCheck,
  Sun, X, Bell, ChevronRight
} from "lucide-react";
import { isFirebaseConfigured } from "../lib/firebase";
import { useTheme, type ThemePreference } from "../providers/ThemeProvider";

type AppShellProps = { children: ReactNode };

const primaryLinks = [
  { to: "/", label: "Overview", icon: Home, end: true },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/notifications", label: "Notifications", icon: Bell }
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
const allLinks = [...primaryLinks, ...workspaceLinks, { to: "/settings", label: "Settings", icon: Settings }];
const pageNames: Record<string, string> = Object.fromEntries(allLinks.map(({to,label}) => [to,label]));

function SidebarLink({ to, label, icon: Icon, end, onNavigate }: LinkItem & { onNavigate?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onNavigate} title={label} aria-label={label}
      className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { preference, setPreference } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const closeMobile = () => setMobileOpen(false);
  const currentPath = location.pathname === "/" ? "/" : `/${location.pathname.split("/").filter(Boolean)[0]}`;
  const currentPage = pageNames[currentPath] ?? "Overview";
  const results = useMemo(() => allLinks.filter(item =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  ), [searchQuery]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery("");
  }, [location.pathname]);

  const openPage = (path: string) => {
    navigate(path);
    setSearchOpen(false);
    setSearchQuery("");
    closeMobile();
  };

  const themeControl = (
    <div className="theme-control" role="group" aria-label="Appearance">
      {themeOptions.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button"
          className={`icon-button theme-option ${preference === value ? "theme-option-active" : ""}`}
          aria-label={label} aria-pressed={preference === value} title={label}
          onClick={() => setPreference(value)}>
          <Icon size={16} />
        </button>
      ))}
    </div>
  );

  const navigation = (
    <>
      <div className="sidebar-brand">
        <div className="brand-mark">A</div>
        <div className="sidebar-brand-copy"><div className="brand-name">araha<span>.</span></div><div className="brand-product">CENTRAL</div></div>
      </div>
      <div className="sidebar-scroll">
        <div className="nav-section-label">PERSONAL</div>
        <nav className="nav-list" aria-label="Main navigation">
          {primaryLinks.map(item => <SidebarLink key={item.to} {...item} onNavigate={closeMobile} />)}
        </nav>
        <div className="nav-section-label nav-section-spaced">YOUR SPACE</div>
        <nav className="nav-list" aria-label="Workspace navigation">
          {workspaceLinks.map(item => <SidebarLink key={item.to} {...item} onNavigate={closeMobile} />)}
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
      <aside className="desktop-sidebar" aria-label="Application sidebar">{navigation}</aside>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMobile} />}
      <aside className={`mobile-sidebar ${mobileOpen ? "mobile-sidebar-open" : ""}`} aria-label="Mobile navigation">
        <button className="mobile-close icon-button" aria-label="Close navigation" onClick={closeMobile}><X size={20} /></button>
        {navigation}
      </aside>
      <div className="main-column">
        <header className="mobile-header">
          <button className="icon-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
          <div className="mobile-brand">araha<span>.</span> <small>CENTRAL</small></div>
          <button className="icon-button" aria-label="Search Araha Central" onClick={() => setSearchOpen(true)}><Search size={19}/></button>
          {themeControl}
        </header>
        <header className="app-topbar">
          <div className="breadcrumb" aria-label="Breadcrumb"><span>Personal</span><ChevronRight size={14}/><strong>{currentPage}</strong></div>
          <div className="topbar-actions">
            <button className="global-search-trigger" onClick={() => setSearchOpen(true)} aria-label="Open global search">
              <Search size={16}/><span>Search anything</span><kbd>Ctrl K</kbd>
            </button>
            {themeControl}
          </div>
        </header>
        {!isFirebaseConfigured && <div className="setup-banner"><span className="setup-dot" /><span>Firebase is not connected yet. The application shell is ready; connect Firebase before enabling sign-in and live data.</span></div>}
        <main className="main-content">{children}</main>
        <footer className="app-footer"><span>ARAHA CENTRAL</span><span>YOUR PERSONAL SPACE. ALL IN ONE PLACE.</span></footer>
      </div>
      {searchOpen && <div className="global-search-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <section className="global-search-dialog" role="dialog" aria-modal="true" aria-labelledby="global-search-title">
          <div className="global-search-input"><Search size={19}/><input autoFocus id="global-search-title" value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search pages and modules…" /><kbd>ESC</kbd><button className="icon-button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={17}/></button></div>
          <div className="global-search-results">
            <div className="global-search-caption">{searchQuery ? "MATCHING PAGES" : "QUICK NAVIGATION"}</div>
            {results.length ? results.map(({to,label,icon:Icon}) => <button key={to} className="global-search-result" onClick={() => openPage(to)}><Icon size={17}/><span>{label}</span><ChevronRight size={15}/></button>) : <div className="global-search-empty">No pages match “{searchQuery}”.</div>}
          </div>
          <div className="global-search-footer">Navigate to any Araha Central module</div>
        </section>
      </div>}
    </div>
  );
}
