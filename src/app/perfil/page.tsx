import { MemberDashboard } from "@/components/members/MemberDashboard";
import { loadProfile, profileSession } from "@/lib/profile";

export const metadata = { title: "Mi perfil | Compañía Easy" };
// El servidor gratuito puede tardar cerca de un minuto en despertarse.
export const maxDuration = 60;

export default async function MiPerfilPage() {
  const viewer = await profileSession();
  return <MemberDashboard {...await loadProfile(viewer, viewer.id)} />;
}
