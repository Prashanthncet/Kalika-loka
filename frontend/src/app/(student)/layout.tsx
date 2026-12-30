import AppShell from "@/components/AppShell";
import { getDisabledPages, requireUser } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const disabled = await getDisabledPages();
  return (
    <AppShell user={{ name: u.name, guest: u.guest }} disabled={disabled}>
      {children}
    </AppShell>
  );
}
