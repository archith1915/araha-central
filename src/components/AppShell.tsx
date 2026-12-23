import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, CalendarDays, CheckSquare, CreditCard, Home, Mail, Menu, Moon, NotebookPen, PanelsTopLeft, Search, Settings, ShieldCheck, Sun, Bell, Laptop, Command as CommandIcon } from "lucide-react";
import { isFirebaseConfigured } from "../lib/firebase";
import { useTheme, type ThemePreference } from "../providers/ThemeProvider";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Separator } from "./ui/separator";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./ui/command";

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
const allLinks = [...primaryLinks, ...workspaceLinks, { to: "/settings", label: "Settings", icon: Settings }];
const pageNames: Record<string, string> = Object.fromEntries(allLinks.map(function (item) { return [item.to, item.label]; }));
const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon },
  { value: "sepia", label: "Sepia", icon: BookOpen }, { value: "system", label: "System", icon: Laptop }
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  function renderLinks(items: typeof primaryLinks) {
    return items.map(function (item) {
      const Icon = item.icon;
      return <NavLink key={item.to} to={item.to} end={"end" in item ? item.end : false} onClick={onNavigate} className={function (state) { return "ac-nav-link" + (state.isActive ? " ac-nav-link-active" : ""); }}>
        <Icon aria-hidden="true" /><span>{item.label}</span>
      </NavLink>;
    });
  }
  return <>
    <div><div className="ac-nav-label">Personal</div><nav aria-label="Personal navigation">{renderLinks(primaryLinks)}</nav></div>
    <Separator className="my-3" />
    <div><div className="ac-nav-label">Your space</div><nav aria-label="Workspace navigation">{renderLinks(workspaceLinks)}</nav></div>
  </>;
}

function ThemeMenu() {
  const theme = useTheme();
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Change appearance"><Sun className="h-4 w-4" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end"><DropdownMenuLabel>Appearance</DropdownMenuLabel><DropdownMenuSeparator />
      {themeOptions.map(function (option) { const Icon = option.icon; return <DropdownMenuItem key={option.value} onSelect={function () { theme.setPreference(option.value); }}><Icon className="mr-2 h-4 w-4" />{option.label}{theme.preference === option.value ? <span className="ml-auto text-xs text-muted-foreground">Selected</span> : null}</DropdownMenuItem>; })}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function AppShell({ children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname === "/" ? "/" : "/" + location.pathname.split("/").filter(Boolean)[0];
  const currentPage = pageNames[currentPath] || "Overview";
  useEffect(function () {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); }
      if (event.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return function () { window.removeEventListener("keydown", onKeyDown); };
  }, []);
  useEffect(function () { setSearchOpen(false); }, [location.pathname]);
  function openPage(path: string) { navigate(path); setSearchOpen(false); }
  return <div className="ac-shell">
    <aside className="ac-sidebar">
      <div className="ac-sidebar-brand"><div className="ac-brand-mark">A</div><div><div className="ac-brand-name">araha<span>.</span></div><div className="ac-brand-caption">CENTRAL</div></div></div>
      <Separator />
      <div className="ac-sidebar-scroll"><Navigation /></div>
      <Separator />
      <div className="ac-sidebar-footer">
        <NavLink to="/settings" className={function (state) { return "ac-nav-link" + (state.isActive ? " ac-nav-link-active" : ""); }}><Settings /><span>Settings</span></NavLink>
        <div className="ac-account"><Avatar><AvatarFallback>A</AvatarFallback></Avatar><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">Personal workspace</div><div className="text-xs text-muted-foreground">Private account</div></div>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Workspace options"><span aria-hidden="true">•••</span></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Personal workspace</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onSelect={function () { navigate("/settings"); }}>Account settings</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        </div>
      </div>
    </aside>
    <div className="ac-main">
      <header className="ac-header">
        <div className="flex items-center gap-2 md:hidden"><Sheet><SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open navigation"><Menu className="h-5 w-5" /></Button></SheetTrigger><SheetContent side="left" className="w-[280px] p-4"><SheetTitle className="mb-4 flex items-center gap-3"><span className="ac-brand-mark">A</span><span>araha.<small className="block text-xs font-normal tracking-widest text-muted-foreground">CENTRAL</small></span></SheetTitle><Separator className="mb-4" /><Navigation /></SheetContent></Sheet><span className="text-sm font-semibold">araha.central</span></div>
        <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex"><span>Personal</span><span>/</span><span className="font-medium text-foreground">{currentPage}</span></div>
        <div className="ml-auto flex items-center gap-2"><Button variant="outline" className="hidden w-56 justify-start text-muted-foreground sm:inline-flex" onClick={function () { setSearchOpen(true); }}><Search className="mr-2 h-4 w-4" /><span>Search anything...</span><kbd className="ml-auto inline-flex h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px]"><CommandIcon className="h-3 w-3" />K</kbd></Button><Button variant="ghost" size="icon" className="sm:hidden" aria-label="Search" onClick={function () { setSearchOpen(true); }}><Search className="h-4 w-4" /></Button><ThemeMenu /></div>
      </header>
      {!isFirebaseConfigured && <div className="mx-4 mt-4 rounded-md border bg-muted/40 px-4 py-3 text-sm text-muted-foreground md:mx-6">Firebase is not connected yet. Connect Firebase before enabling sign-in and live data.</div>}
      <main className="ac-content">{children}</main>
    </div>
    {searchOpen && <div className="ac-command-overlay" onMouseDown={function (event) { if (event.target === event.currentTarget) setSearchOpen(false); }}><div className="ac-command-dialog" role="dialog" aria-modal="true" aria-label="Search Araha Central"><Command><CommandInput placeholder="Search pages and modules..." /><CommandList><CommandEmpty>No pages found.</CommandEmpty><CommandGroup heading="Navigation">{allLinks.map(function (item) { const Icon = item.icon; return <CommandItem key={item.to} value={item.label} onSelect={function () { openPage(item.to); }}><Icon className="mr-2 h-4 w-4" />{item.label}</CommandItem>; })}</CommandGroup></CommandList></Command></div></div>}
  </div>;
}
