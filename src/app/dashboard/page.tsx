import { redirect } from "next/navigation";
import { profileSession } from "@/lib/profile";

/** Adonde se llega al iniciar sesión: cada rol a lo suyo. */
export default async function DashboardPage() {
  const { role } = await profileSession();
  if (role === "infraestructura" || role === "formacion") redirect(`/dashboard/${role}`);
  redirect("/perfil");
}
