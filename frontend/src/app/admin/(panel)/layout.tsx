import AdminShell from "@/components/AdminShell";
import { requireAdmin } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const a = await requireAdmin();
  return <AdminShell user={{ name: a.name, username: a.username }}>{children}</AdminShell>;
}
