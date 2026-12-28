import CompanyMembersHierarchy from "@/components/members/CompanyMembersHierarchy";
import { fetchPublic } from "@/lib/public-backend";
import type { ActiveMemberInput, MemberType } from "@/components/members/company-members-hierarchy/types";

export const revalidate = 60;
export const maxDuration = 60;

type PublicMemberResponse = {
  id: number;
  name: string;
  category: string | null;
  division: string | null;
  rank: { id: number; name: string } | null;
  reserve?: boolean;
  photoId?: string | null;
};

function mapCategory(category: string | null | undefined): MemberType | null {
  const c = String(category ?? "").toLowerCase();
  if (c === "oficial") return "Oficial";
  if (c === "suboficial") return "SubOficial";
  if (c === "enlistado") return "Enlistado";
  return null;
}

export default async function MiembrosPage() {
  const data = await fetchPublic<PublicMemberResponse[]>("/public/members", revalidate);
  const members = (data ?? []).map(
    (u) =>
      ({
        id: u.id,
        name: u.name,
        type: mapCategory(u.category) ?? "Enlistado",
        division: u.division ?? "",
        rank: String(u.rank?.name ?? "").trim() || "Aspirante",
        photoId: u.photoId ?? null,
        reserve: Boolean(u.reserve),
      }) satisfies ActiveMemberInput,
  );

  return <CompanyMembersHierarchy members={members} />;
}
