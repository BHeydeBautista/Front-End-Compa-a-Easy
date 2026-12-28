"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";

const round =
  "grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

export function Gallery({ images }: { images: { src: string; alt: string }[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<number | null>(null);

  const move = (by: number) => setCurrent((i) => (i === null ? i : (i + by + images.length) % images.length));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((img, index) => (
          <button
            key={img.src}
            type="button"
            aria-label={`Ampliar foto ${index + 1} de ${images.length}`}
            onClick={() => {
              setCurrent(index);
              dialogRef.current?.showModal();
            }}
            className="group relative aspect-video overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/60"
          >
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
            />
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Foto ampliada"
        onClose={() => setCurrent(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move(1);
          if (e.key === "ArrowLeft") move(-1);
        }}
        className="m-auto w-[min(94vw,80rem)] max-w-none overflow-hidden rounded-2xl bg-black p-0 backdrop:bg-black/85"
      >
        {current === null ? null : (
          <div className="relative aspect-video max-h-[90dvh] w-full">
            <Image src={images[current].src} alt={images[current].alt} fill sizes="94vw" className="object-contain" />
            <button type="button" aria-label="Cerrar" onClick={() => dialogRef.current?.close()} className={`${round} absolute right-3 top-3`}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Foto anterior" onClick={() => move(-1)} className={`${round} absolute left-3 top-1/2 -translate-y-1/2`}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Foto siguiente" onClick={() => move(1)} className={`${round} absolute right-3 top-1/2 -translate-y-1/2`}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs tabular-nums text-white" aria-live="polite">
              {current + 1} de {images.length}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
