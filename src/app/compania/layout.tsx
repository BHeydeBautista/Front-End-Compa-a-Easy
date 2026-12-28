import type { ReactNode } from "react";
import { CompanyNav } from "@/components/company/CompanyNav";

export default function CompaniaLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CompanyNav />
      {children}
    </>
  );
}
