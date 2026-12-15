import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return <AdminShell email={user.username || "garage"}>{children}</AdminShell>;
}
