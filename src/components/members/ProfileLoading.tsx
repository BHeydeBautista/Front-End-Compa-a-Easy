/** Lo que se ve al instante mientras llega un perfil. */
export function ProfileLoading() {
  const block = "rounded-2xl border border-foreground/10 bg-foreground/5 motion-safe:animate-pulse";
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10" role="status">
      <p className="mb-4 text-sm font-medium text-foreground/80">Cargando perfil…</p>
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]" aria-hidden="true">
        <div className={`h-[30rem] ${block}`} />
        <div className={`h-[30rem] ${block}`} />
      </div>
    </div>
  );
}
