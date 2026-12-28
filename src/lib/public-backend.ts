// El backend gratuito se duerme y tarda casi un minuto en despertar.
const TIMEOUT_MS = 50_000;

// Datos públicos para páginas con `revalidate`. Si el backend falla, lanza el
// error para que Next conserve la última versión buena de la página; durante el
// build no hay versión anterior, así que devuelve null y la página sale igual.
export async function fetchPublic<T>(path: string, revalidate: number): Promise<T | null> {
  const base = (
    process.env.AUTH_BACKEND_URL ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3001" : "")
  ).replace(/\/+$/, "");
  if (!base) return null;

  try {
    const res = await fetch(`${base}${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`${path} respondió ${res.status}`);
    return (await res.json()) as T;
  } catch (error) {
    const keepLastPage =
      process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
    if (keepLastPage) throw error;
    return null;
  }
}
