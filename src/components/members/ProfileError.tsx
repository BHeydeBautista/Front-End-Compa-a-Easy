"use client";

import { RetryButton } from "./RetryButton";

export function ProfileError() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6" role="alert">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">No pudimos cargar esta página</h1>
      <p className="mb-6 mt-3 text-base text-foreground/80">El servidor tardó demasiado en contestar. Suele andar al segundo intento.</p>
      <RetryButton />
    </div>
  );
}
