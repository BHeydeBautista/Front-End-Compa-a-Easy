import Image from "next/image";
import type { CompanyMember, RankGroup } from "../types";
import MemberCard from "./MemberCard";

export function RankBlock({ group }: { group: RankGroup }) {
  return (
    <section>
      <div className="flex items-center gap-3">
        <Image src={group.rankImg} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
        <h3 className="text-sm font-semibold text-foreground/80">{group.rank}</h3>
        <div className="h-px flex-1 bg-foreground/10" />
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
        {group.members.map((member) => (
          <li key={member.id ?? member.name}>
            <MemberCard member={member} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RankBlockCustom({
  title,
  img,
  members,
}: {
  title: string;
  img: string;
  members: CompanyMember[];
}) {
  return <RankBlock group={{ rank: title, rankImg: img, members }} />;
}
