import { NextResponse } from "next/server";
import { currentViewer, fetchNotices } from "@/lib/member-access";

export const maxDuration = 60;

export async function GET() {
  const [{ access, photo }, notices] = await Promise.all([currentViewer(), fetchNotices()]);
  return NextResponse.json(
    { member: access === "member", photo, notices: notices ?? [] },
    { status: access === "unknown" ? 503 : 200, headers: { "Cache-Control": "private, no-store" } },
  );
}
