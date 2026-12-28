/** Llamada al backend con sesión. Lanza un mensaje que se puede mostrar. */
export async function apiRequest<T>(
  url: string,
  accessToken: string,
  opts: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(opts.body ? { "Content-Type": "application/json" } : null),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new Error("No hay conexión con el servidor. Probá de nuevo en un minuto.");
  }

  if (res.status === 401) throw new Error("Tu sesión venció. Volvé a entrar.");
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(data?.message) ? data.message.join(". ") : data?.message;
    throw new Error(message || `El servidor respondió con el error ${res.status}.`);
  }
  return (await res.json()) as T;
}
