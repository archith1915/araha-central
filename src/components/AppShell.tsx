import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, CalendarDays, CheckSquare, CreditCard, Home, Mail, Bell, NotebookPen, PanelsTopLeft, Search, Settings, ShieldCheck, Sun, Moon, Laptop } from "lucide-react";
import { isFirebaseConfigured } from "../lib/firebase";
import { useTheme, type ThemePreference } from "../providers/ThemeProvider";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "./ui/command";
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarInset, SidebarTrigger, SidebarSeparator } from "./ui/sidebar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

type AppShellProps = { children: ReactNode };
const personal = [
  { path: "/", label: "Overview", icon: Home },
  { path: "/tasks", label: "Tasks", icon: CheckSquare },
  { path: "/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/notifications", label: "Notifications", icon: Bell }
];
const workspace = [
  { path: "/journal", label: "Journal", icon: NotebookPen },
  { path: "/notes", label: "Notes", icon: BookOpen },
  { path: "/subscriptions", label: "Subscriptions", icon: CreditCard },
  { path: "/warranties", label: "Warranties", icon: ShieldCheck },
  { path: "/pages", label: "Custom pages", icon: PanelsTopLeft },
  { path: "/email", label: "Email", icon: Mail }
];
const allLinks = [...personal, ...workspace, { path: "/settings", label: "Settings", icon: Settings }];
const themes: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon },
  { value: "sepia", label: "Sepia", icon: BookOpen }, { value: "system", label: "System", icon: Laptop }
];

export function AppShell({ children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const currentPath = location.pathname === "/" ? "/" : "/" + location.pathname.split("/").filter(Boolean)[0];
  const current = allLinks.find((item) => item.path === currentPath);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); }
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => setSearchOpen(false), [location.pathname]);
  const renderMenu = (items: typeof personal) => <SidebarMenu>{items.map((item) => {
    const Icon = item.icon;
    return <SidebarMenuItem key={item.path}><SidebarMenuButton isActive={currentPath === item.path} onClick={() => navigate(item.path)}><Icon className="size-4" /><span>{item.label}</span></SidebarMenuButton></SidebarMenuItem>;
  })}</SidebarMenu>;
  return <SidebarProvider>
    <Sidebar>
      <SidebarHeader><div className="flex size-8 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">A</div><div className="grid flex-1 text-left text-sm leading-tight"><span className="truncate font-semibold">araha.central</span><span className="truncate text-xs text-muted-foreground">Personal workspace</span></div></SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <SidebarGroup><SidebarGroupLabel>Personal</SidebarGroupLabel><SidebarGroupContent>{renderMenu(personal)}</SidebarGroupContent></SidebarGroup>
        <SidebarGroup><SidebarGroupLabel>Your space</SidebarGroupLabel><SidebarGroupContent>{renderMenu(workspace)}</SidebarGroupContent></SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu><SidebarMenuItem><SidebarMenuButton isActive={currentPath === "/settings"} onClick={() => navigate("/settings")}><Settings className="size-4"/><span>Settings</span></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
        <div className="px-2 text-xs text-muted-foreground">Private account</div>
      </SidebarFooter>
    </Sidebar>
    <SidebarInset>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background px-4">
        <SidebarTrigger />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <div className="text-sm font-medium">{current?.label ?? "Overview"}</div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setSearchOpen(true)}><Search className="mr-2 size-4"/><span className="hidden sm:inline">Search</span><kbd className="ml-2 rounded border bg-muted px-1.5 py-0.5 text-[10px]">⌘K</kbd></Button>
          <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Change appearance"><Sun className="size-4"/></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Appearance</DropdownMenuLabel><DropdownMenuSeparator/>{themes.map(({value,label,icon:Icon})=><DropdownMenuItem key={value} onSelect={()=>theme.setPreference(value)}><Icon className="mr-2 size-4"/>{label}{theme.preference===value?<span className="ml-auto text-xs text-muted-foreground">Selected</span>:null}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
        </div>
      </header>
      {!isFirebaseConfigured && <div className="p-4"><div className="rounded-md border bg-muted p-3 text-sm text-muted-foreground">Firebase is not connected yet. Connect Firebase before enabling sign-in and live data.</div></div>}
      <main className="flex-1 p-4 md:p-6">{children}</main>
    </SidebarInset>
    <Dialog open={searchOpen} onOpenChange={setSearchOpen}><DialogContent className="overflow-hidden p-0 sm:max-w-lg"><DialogHeader className="sr-only"><DialogTitle>Search Araha Central</DialogTitle></DialogHeader><Command><CommandInput placeholder="Search modules..."/><CommandList><CommandEmpty>No pages found.</CommandEmpty><CommandGroup heading="Navigation">{allLinks.map((item)=>{const Icon=item.icon;return <CommandItem key={item.path} value={item.label} onSelect={()=>{navigate(item.path);setSearchOpen(false);}}><Icon className="mr-2 size-4"/>{item.label}</CommandItem>;})}</CommandGroup></CommandList></Command></DialogContent></Dialog>
  </SidebarProvider>;
}