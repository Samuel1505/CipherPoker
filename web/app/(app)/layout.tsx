import type { ReactNode } from "react";
import { AppProviders } from "@/components/app/AppProviders";
import { AppHeader } from "@/components/app/AppHeader";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppProviders>
      <AppHeader />
      <div className="flex flex-1 flex-col">{children}</div>
    </AppProviders>
  );
}
