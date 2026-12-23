"use client";

import * as React from "react";
import { PanelLeft } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./button";
import { Separator } from "./separator";
import { Sheet, SheetContent, SheetTitle } from "./sheet";

type SidebarContextValue = { openMobile: boolean; setOpenMobile: (open: boolean) => void };
const SidebarContext = React.createContext<SidebarContextValue | null>(null);
function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) throw new Error("Sidebar components must be used within SidebarProvider.");
  return context;
}
function SidebarProvider({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const [openMobile, setOpenMobile] = React.useState(false);
  return <SidebarContext.Provider value={{ openMobile, setOpenMobile }}>
    <div data-slot="sidebar-wrapper" className={cn("group/sidebar-wrapper flex min-h-svh w-full", className)} {...props}>{children}</div>
  </SidebarContext.Provider>;
}
function Sidebar({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) {
  const { openMobile, setOpenMobile } = useSidebar();
  return <>
    <aside data-slot="sidebar" className={cn("fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground md:flex", className)} {...props}>{children}</aside>
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent side="left" className="w-64 p-0 md:hidden"><SheetTitle className="sr-only">Navigation</SheetTitle><div className="flex h-full flex-col">{children}</div></SheetContent>
    </Sheet>
  </>;
}
function SidebarHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sidebar-header" className={cn("flex h-16 shrink-0 items-center gap-2 px-4", className)} {...props} />;
}
function SidebarContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sidebar-content" className={cn("flex min-h-0 flex-1 flex-col gap-2 overflow-auto px-2 py-4", className)} {...props} />;
}
function SidebarGroup({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sidebar-group" className={cn("relative flex w-full min-w-0 flex-col p-2", className)} {...props} />;
}
function SidebarGroupLabel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sidebar-group-label" className={cn("flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70", className)} {...props} />;
}
function SidebarMenu({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) {
  return <ul data-slot="sidebar-menu" className={cn("flex w-full min-w-0 flex-col gap-1", className)} {...props} />;
}
function SidebarMenuItem({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return <li data-slot="sidebar-menu-item" className={cn("group/menu-item relative", className)} {...props} />;
}
function SidebarMenuButton({ children, isActive = false, className, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { isActive?: boolean }) {
  return <button data-slot="sidebar-menu-button" data-active={isActive} onClick={onClick} className={cn("peer/menu-button flex h-9 w-full items-center gap-2 overflow-hidden rounded-md px-2 text-left text-sm outline-none ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground", className)} {...props}>{children}</button>;
}
function SidebarFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sidebar-footer" className={cn("mt-auto flex flex-col gap-2 p-3", className)} {...props} />;
}
function SidebarInset({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <main data-slot="sidebar-inset" className={cn("min-w-0 flex-1 bg-background md:ml-64", className)} {...props} />;
}
function SidebarTrigger({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { setOpenMobile } = useSidebar();
  return <Button data-slot="sidebar-trigger" variant="ghost" size="icon" className={cn("md:hidden", className)} onClick={() => setOpenMobile(true)} {...props}><PanelLeft /></Button>;
}
export { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarInset, SidebarTrigger };
