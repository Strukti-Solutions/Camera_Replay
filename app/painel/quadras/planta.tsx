import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { PisoDaQuadra } from "@/app/componentes/miniatura-quadra";
import type { EstadoCamera } from "../cameras";

// A quadra vista de cima, com a câmera na beira de baixo e a luz dela sobre o piso: ciano
// acesa quando está no ar, vermelha tracejada sem sinal, nenhuma nos outros estados.
// É desenho: o texto ao lado diz a mesma coisa.
export function PlantaDaQuadra({ tipo, estado }: { tipo: TipoDeQuadra; estado: EstadoCamera }) {
  return (
    <svg className="pn-planta-desenho" viewBox="0 0 200 148" aria-hidden="true">
      <g opacity={estado === "sem-sinal" ? 0.5 : undefined}>
        <PisoDaQuadra tipo={tipo} />
      </g>
      {estado === "no-ar" && (
        <g fill="#5fe3e8">
          <path d="M100 138L-24 0h248z" opacity="0.2" />
          <path d="M100 138L24 0h152z" opacity="0.16" />
          <path d="M100 138L-24 0M100 138L224 0" stroke="#5fe3e8" strokeWidth="1.5" opacity="0.75" />
          <circle cx="100" cy="138" r="9" />
          <path d="M96 134h6v8h-6zM103 137l4-2.5v7l-4-2.5z" fill="#08121d" />
        </g>
      )}
      {estado === "sem-sinal" && (
        <g fill="none" stroke="#ff8a80" strokeWidth="1.5">
          <path d="M100 138L-24 0M100 138L224 0" strokeDasharray="5 5" />
          <circle cx="100" cy="138" r="9" fill="#ff8a80" stroke="none" />
          <path d="M96.5 134.5l7 7M103.5 134.5l-7 7" stroke="#08121d" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
