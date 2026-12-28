import { NextResponse } from "next/server";
import { memberAccess } from "@/lib/member-access";

export const maxDuration = 60;

export async function GET() {
  const access = await memberAccess();
  return NextResponse.json(
    { member: access === "member" },
    { status: access === "unknown" ? 503 : 200, headers: { "Cache-Control": "private, no-store" } },
  );
}
