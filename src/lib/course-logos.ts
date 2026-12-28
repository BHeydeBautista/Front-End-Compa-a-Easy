import "server-only";
import fs from "node:fs";
import path from "node:path";

const normalizeKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase();

/** Dibujos de public/img/Cursos por código de curso. "X.png" le gana a "X.1.png". */
function readLogos() {
  const root = path.join(process.cwd(), "public", "img", "Cursos");
  const logos: Record<string, string> = {};
  const walk = (dir: string, url: string) => {
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const src = `${url}/${entry.name}`;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), src);
      else if (/\.png$/i.test(entry.name)) {
        const variant = /\.1\.png$/i.test(entry.name);
        const code = normalizeKey(entry.name.replace(/(\.1)?\.png$/i, ""));
        if (!logos[code] || (!variant && logos[code].endsWith(".1.png"))) logos[code] = src;
      }
    }
  };
  walk(root, "/img/Cursos");
  return logos;
}

const logos = readLogos();

export const courseLogo = (code: string) => logos[normalizeKey(code)] ?? null;
