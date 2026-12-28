import { redirect } from "next/navigation";
import { MemberDashboard } from "@/components/members/MemberDashboard";
import { loadProfile, profileSession } from "@/lib/profile";

// El servidor gratuito puede tardar cerca de un minuto en despertarse.
export const maxDuration = 60;

export default async function PerfilPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = Number((await params).id);
  if (!Number.isInteger(userId) || userId <= 0) redirect("/miembros");
  const viewer = await profileSession();
  if (viewer.id === userId) redirect("/perfil");
  return <MemberDashboard key={userId} {...await loadProfile(viewer, userId)} />;
}
