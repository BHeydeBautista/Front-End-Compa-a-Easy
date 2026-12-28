import CompanyMembersHierarchy from "@/components/members/CompanyMembersHierarchy";
import type { ActiveMemberInput, MemberType } from "@/components/members/company-members-hierarchy/types";

const MEMBERS_REVALIDATE_SECONDS = 60;
const FETCH_TIMEOUT_MS = 8000;

export const revalidate = 60;

type PublicMemberResponse = {
  id: number;
  name: string;
  category: string | null;
  division: string | null;
  rank: { id: number; name: string } | null;
  reserve?: boolean;
};

function mapCategory(category: string | null | undefined): MemberType | null {
  const c = String(category ?? "").toLowerCase();
  if (c === "oficial") return "Oficial";
  if (c === "suboficial") return "SubOficial";
  if (c === "enlistado") return "Enlistado";
  return null;
}

export default async function MiembrosPage() {
  const backendBaseUrl = (
    process.env.AUTH_BACKEND_URL ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3001" : "")
  ).replace(/\/+$/, "");

  if (!backendBaseUrl) {
    return <CompanyMembersHierarchy members={[]} />;
  }

  let members: ActiveMemberInput[] = [];
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = new AbortController();
    timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const response = await fetch(`${backendBaseUrl}/public/members`, {
      method: "GET",
      signal: controller.signal,
      next: { revalidate: MEMBERS_REVALIDATE_SECONDS },
    });

    if (response.ok) {
      const data = (await response.json()) as PublicMemberResponse[];
      members = (data ?? []).flatMap((u) => {
        const division = u.division ?? "";
        const rank = String(u.rank?.name ?? "").trim() || "Aspirante";
        const type = mapCategory(u.category) ?? "Enlistado";

        return [
          {
            id: u.id,
            name: u.name,
            type,
            division,
            rank,
            reserve: Boolean(u.reserve),
          } satisfies ActiveMemberInput,
        ];
      });
    }
  } catch {
    members = [];
  } finally {
    if (timeout) clearTimeout(timeout);
  }

  return <CompanyMembersHierarchy members={members} />;
}
