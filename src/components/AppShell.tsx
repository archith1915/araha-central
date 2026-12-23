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
const pageNames: Record<string, string> = Object.fromEntries(allLinks.map((item) => [item.to, item.label]));
const themeOptions: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "sepia", label: "Sepia", icon: BookOpen },
  { value: "system", label: "System", icon: Laptop }
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const renderLinks = (items: typeof primaryLinks) => items.map((item) => {
    const Icon = item.icon;
    return <NavLink key={item.to} to={item.to} end={"end" in item ? item.end : false} onClick={onNavigate}
      className={({ isActive }) => `flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors hover:bg-accent hover:text-accent-foreground ${isActive ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground"}`}>
      <Icon className="size-4" aria-hidden="true" /><span>{item.label}</span>
    </NavLink>;
  });
  return <div className="space-y-5">
    <div><p className="mb-2 px-3 text-xs font-medium text-muted-foreground">Personal</p><nav aria-label="Personal navigation" className="space-y-1">{renderLinks(primaryLinks)}</nav></div>
    <Separator />
    <div><p className="mb-2 px-3 text-xs font-medium text-muted-foreground">Your space</p><nav aria-label="Workspace navigation" className="space-y-1">{renderLinks(workspaceLinks)}</nav></div>
  </div>;
}

function ThemeMenu() {
  const theme = useTheme();
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Change appearance"><Sun className="size-4" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end"><DropdownMenuLabel>Appearance</DropdownMenuLabel><DropdownMenuSeparator />
      {themeOptions.map((option) => { const Icon = option.icon; return <DropdownMenuItem key={option.value} onSelect={() => theme.setPreference(option.value)}><Icon className="mr-2 size-4" />{option.label}{theme.preference === option.value ? <span className="ml-auto text-xs text-muted-foreground">Selected</span> : null}</DropdownMenuItem>; })}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function AppShell({ children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname === "/" ? "/" : "/" + location.pathname.split("/").filter(Boolean)[0];
  const currentPage = pageNames[currentPath] || "Overview";
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); }
      if (event.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => setSearchOpen(false), [location.pathname]);
  const openPage = (path: string) => { navigate(path); setSearchOpen(false); };
  return <div className="min-h-screen bg-background text-foreground">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-background md:flex">
      <div className="flex h-16 items-center gap-3 px-6">
        <div className="grid size-9 place-items-center rounded-md bg-primary text-lg font-semibold text-primary-foreground">A</div>
        <div><div className="text-lg font-semibold tracking-tight">araha.</div><div className="text-[10px] tracking-[0.22em] text-muted-foreground">CENTRAL</div></div>
      </div>
      <Separator />
      <div className="flex-1 overflow-y-auto px-3 py-5"><Navigation /></div>
      <Separator />
      <div className="space-y-3 p-4">
        <NavLink to="/settings" className={({ isActive }) => `flex h-9 items-center gap-3 rounded-md px-3 text-sm hover:bg-accent ${isActive ? "bg-accent font-medium" : "text-muted-foreground"}`}><Settings className="size-4" />Settings</NavLink>
        <div className="flex items-center gap-3 px-2">
          <Avatar className="size-8"><AvatarFallback>A</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">Personal workspace</p><p className="text-xs text-muted-foreground">Private account</p></div>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Workspace options">•••</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Personal workspace</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => navigate("/settings")}>Account settings</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
        </div>
      </div>
    </aside>
    <div className="md:pl-64">
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
        <div className="flex items-center gap-2 md:hidden">
          <Sheet><SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Open navigation"><Menu className="size-5" /></Button></SheetTrigger>
            <SheetContent side="left" className="w-[280px] p-4"><SheetTitle className="mb-5 flex items-center gap-3"><span className="grid size-9 place-items-center rounded-md bg-primary font-semibold text-primary-foreground">A</span><span>araha.<small className="block text-xs font-normal tracking-widest text-muted-foreground">CENTRAL</small></span></SheetTitle><Navigation /></SheetContent>
          </Sheet><span className="text-sm font-semibold">araha.central</span>
        </div>
        <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex"><span>Personal</span><span>/</span><span className="font-medium text-foreground">{currentPage}</span></div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="hidden w-56 justify-start text-muted-foreground sm:inline-flex" onClick={() => setSearchOpen(true)}><Search className="mr-2 size-4" /><span>Search pages...</span><kbd className="ml-auto rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]"><CommandIcon className="inline size-3" />K</kbd></Button>
          <Button variant="ghost" size="icon" className="sm:hidden" aria-label="Search" onClick={() => setSearchOpen(true)}><Search className="size-4" /></Button><ThemeMenu />
        </div>
      </header>
      {!isFirebaseConfigured && <div className="mx-4 mt-4 rounded-md border bg-muted/40 px-4 py-3 text-sm text-muted-foreground md:mx-6">Firebase is not connected yet. Connect Firebase before enabling sign-in and live data.</div>}
      <main className="mx-auto w-full max-w-screen-2xl p-4 md:p-6 lg:p-8">{children}</main>
    </div>
    {searchOpen && <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[15vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
      <div className="w-full max-w-xl overflow-hidden rounded-lg border bg-popover shadow-lg" role="dialog" aria-modal="true" aria-label="Search Araha Central">
        <Command><CommandInput placeholder="Search pages and modules..." /><CommandList><CommandEmpty>No pages found.</CommandEmpty><CommandGroup heading="Navigation">{allLinks.map((item) => { const Icon = item.icon; return <CommandItem key={item.to} value={item.label} onSelect={() => openPage(item.to)}><Icon className="mr-2 size-4" />{item.label}</CommandItem>; })}</CommandGroup></CommandList></Command>
      </div>
    </div>}
  </div>;
}