import { NextResponse } from "next/server";
import { currentViewer } from "@/lib/member-access";

export const maxDuration = 60;

export async function GET() {
  const { access, photo } = await currentViewer();
  return NextResponse.json(
    { member: access === "member", photo },
    { status: access === "unknown" ? 503 : 200, headers: { "Cache-Control": "private, no-store" } },
  );
}
