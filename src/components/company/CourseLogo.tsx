"use client";

import Image from "next/image";
import { useState } from "react";

export function CourseLogo({ code }: { code: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <span className="h-12 w-12 shrink-0" aria-hidden="true" />;
  return (
    <Image
      src={`/img/Cursos/${code}.png`}
      alt=""
      width={48}
      height={48}
      className="h-12 w-12 shrink-0 object-contain"
      onError={() => setMissing(true)}
    />
  );
}
