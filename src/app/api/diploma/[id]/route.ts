import { fetchDiploma } from "@/lib/member-access";

export const maxDuration = 60;

// El diploma es privado: el servidor decide según quién lo pide.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = /^[0-9a-f-]{36}$/i.test(id) ? await fetchDiploma(id) : null;
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !["image/jpeg", "image/webp"].includes(type)) {
    return new Response("No se encontró el diploma.", {
      status: res && res.status >= 500 ? 502 : 404,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(res.body, {
    headers: { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" },
  });
}
