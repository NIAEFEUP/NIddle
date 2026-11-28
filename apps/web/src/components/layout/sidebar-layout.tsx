import * as React from "react";
import { Outlet } from "react-router";
import { DataLoadingState } from "@/components/data-table/data-state-view";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { User as UserType } from "@/hooks/use-auth";

interface SidebarLayoutProps {
  user: UserType | null;
  onLogout: () => Promise<void>;
  currentPath: string;
}

export function SidebarLayout({
  user,
  onLogout,
  currentPath,
}: SidebarLayoutProps) {
  return (
    <SidebarProvider>
      <AppSidebar user={user} onLogout={onLogout} currentPath={currentPath} />
      <SidebarInset>
        <div className="flex-1 p-6 py-4">
          <React.Suspense
            fallback={<DataLoadingState message="Loading page..." />}
          >
            <Outlet />
          </React.Suspense>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
