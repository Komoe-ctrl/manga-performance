import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SHARE_IMAGE } from "@/lib/seo/pages";

export const alt = SHARE_IMAGE.alt;
export const size = { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height };
export const contentType = "image/png";

// Lu une fois, au chargement du module : l'image reste ainsi générée au build, pas à chaque visite.
const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/images/logo-mark.png")).toString("base64")}`;

/** Image de partage (réseaux sociaux, WhatsApp) aux couleurs de la charte, générée au build. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#1A2B4A", color: "#FFFFFF", padding: "72px 80px", borderBottom: "16px solid #F5B700" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ display: "flex", background: "#FFFFFF", borderRadius: 24, padding: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={logo} width={100} height={100} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 46, letterSpacing: 2 }}>MANGA</span>
            <span style={{ fontSize: 30, letterSpacing: 8, color: "#F5B700" }}>PERFORMANCE</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ fontSize: 74, lineHeight: 1.1 }}>Vos coûts vous échappent ?</span>
          <span style={{ fontSize: 74, lineHeight: 1.1, color: "#F5B700" }}>Pilotez-les.</span>
        </div>
        <span style={{ fontSize: 32, color: "#CBD5E1" }}>Audit, data et contrôle de gestion à Abidjan</span>
      </div>
    ),
    size,
  );
}
