import { redirect } from "next/navigation";
import { ehAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Protege todo o /admin: só entra quem estiver logado E for admin.
export default async function AdminLayout({ children }) {
  if (!(await ehAdmin())) {
    redirect("/login?next=/admin");
  }
  return children;
}
