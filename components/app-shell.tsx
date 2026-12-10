"use client";

import AppSidebar from "@/components/app-sidebar";
import { ExerciseProvider } from "@/components/exercise-provider";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { MoonLoader } from "react-spinners";
import { Suspense } from "react";
import { usePathname } from "next/navigation";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith("/auth");

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <Suspense fallback={<MoonLoader />}>
        <ExerciseProvider>
          <AppSidebar />
          <main className="flex flex-col gap-2 w-full p-8">
            <SidebarTrigger className="initial" />
            {children}
          </main>
        </ExerciseProvider>
      </Suspense>
    </SidebarProvider>
  );
}
