import type { TipoDeQuadra } from "./cena/geometria";

const LINHA = { fill: "none", stroke: "#ffffff", strokeWidth: 2.4 } as const;

const DESENHO: Record<"society" | "areia" | "padel", React.ReactNode> = {
  society: (
    <>
      <rect width="200" height="120" fill="#1f6b4c" />
      {[12, 62, 112, 162].map((x) => (
        <rect key={x} x={x} width="25" height="120" fill="#000000" opacity="0.09" />
      ))}
      <g {...LINHA}>
        <rect x="12" y="10" width="176" height="100" />
        <path d="M100 10v100M12 34h26v52H12M188 34h-26v52h26M12 50h-5v20h5M188 50h5v20h-5" />
        <circle cx="100" cy="60" r="15" />
      </g>
    </>
  ),
  areia: (
    <>
      <rect width="200" height="120" fill="#c79f62" />
      <rect x="22" y="22" width="156" height="76" fill="none" stroke="#0353ad" strokeWidth="2.4" />
      <path d="M100 12v96" stroke="#08121d" strokeWidth="3" strokeDasharray="3 2" />
    </>
  ),
  padel: (
    <>
      <rect width="200" height="120" fill="#0a2c52" />
      <rect x="16" y="16" width="168" height="88" fill="#0c57ad" />
      <path d="M46 16v88M154 16v88M46 60h108" {...LINHA} />
      <path d="M100 12v96" stroke="#ffffff" strokeWidth="3" />
      <path d="M40 13H13v94h27M160 13h27v94h-27" fill="none" stroke="#5fe3e8" strokeWidth="3" />
    </>
  ),
};

// Só o chão e as linhas, em 200 x 120, para quem desenha mais coisa em volta.
export function PisoDaQuadra({ tipo }: { tipo: TipoDeQuadra }) {
  return DESENHO[tipo === "beach" || tipo === "volei" ? "areia" : tipo];
}

// Quadra vista de cima, só para reconhecer o esporte de relance. `camera` marca
// a quadra que tem replay. É decoração: o texto ao lado diz as duas coisas.
export function MiniaturaDaQuadra({ tipo, camera = false }: { tipo: TipoDeQuadra; camera?: boolean }) {
  return (
    <svg className="qh-miniatura" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <PisoDaQuadra tipo={tipo} />
      {camera && (
        <g transform="translate(152 6) scale(1.35)">
          <rect width="29" height="21" rx="4" fill="#08121d" />
          <rect x="4" y="5" width="13" height="11" rx="2" fill="#5fe3e8" />
          <path d="m18 9 6-4v11l-6-4z" fill="#5fe3e8" />
        </g>
      )}
    </svg>
  );
}

export function SeloReplay({ children }: { children: React.ReactNode }) {
  return (
    <span className="qh-selo">
      <svg viewBox="0 0 24 19" width="19" height="15" fill="currentColor" aria-hidden="true">
        <path d="M2 3h14a2 2 0 0 1 2 2v2.5L23 4v11l-5-3.5V14a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      </svg>
      {children}
    </span>
  );
}
