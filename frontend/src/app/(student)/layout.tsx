import AppShell from "@/components/AppShell";
import { requireUser } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <AppShell title="English Tutor" user={{ name: u.name, guest: u.guest }}>
      {children}
    </AppShell>
  );
}
