import { permanentRedirect } from "next/navigation";

/** Dirección vieja de Mi perfil. */
export default function AjustesPage() {
  permanentRedirect("/perfil");
}
