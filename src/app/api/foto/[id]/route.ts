// Las fotos de perfil aprobadas, servidas desde la propia página: el backend
// gratuito se duerme y así quedan guardadas en la red de Vercel.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = (process.env.AUTH_BACKEND_URL ?? "").replace(/\/+$/, "");
  if (!base || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });

  const res = await fetch(`${base}/public/photos/${id}`, { cache: "no-store" }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !["image/jpeg", "image/webp"].includes(type)) {
    return new Response(null, { status: res && res.status < 500 ? 404 : 502, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(res.body, {
    headers: {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      // Cada foto tiene su propio id. Un día: si se quita, deja de verse pronto.
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
