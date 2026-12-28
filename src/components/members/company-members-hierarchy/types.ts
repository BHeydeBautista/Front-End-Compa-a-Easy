export type DivisionKey = "Fenix" | "Pegasus";

export type MemberType = "Oficial" | "SubOficial" | "Enlistado";

// Nombre del rango tal como está en la planilla de la Compañía.
export type Rank = string;

export type CompanyMember = {
  id?: number;
  name: string;
  rank: Rank;
  type: MemberType;
  division: DivisionKey;
  avatarUrl: string;
  photoId?: string | null;
  reserve?: boolean;
};

export type RankGroup = {
  rank: Rank;
  rankImg: string;
  members: CompanyMember[];
};

export type CategoryDefinition = {
  title: string;
  layout: "single" | "divisions";
  types: MemberType[];
};

export type CategoryGroup =
  | {
      title: string;
      layout: "single";
      ranks: RankGroup[];
    }
  | {
      title: string;
      layout: "divisions";
      divisions: Record<DivisionKey, RankGroup[]>;
    };

export type ActiveMemberInput = {
  id?: number;
  name: string;
  rank: Rank;
  type: MemberType;
  division: string;
  photoId?: string | null;
  reserve?: boolean;
};
