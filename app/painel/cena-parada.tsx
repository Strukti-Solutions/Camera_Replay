import type { ReactNode } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";

// A quadra à noite da home, parada: esta é uma tela de trabalho, aberta várias vezes ao
// dia. A imagem é enfeite; `children` são os avisos por cima dela.
export function CenaParada({ tipo, children }: { tipo: TipoDeQuadra; children?: ReactNode }) {
  return (
    <div className={tipo === "society" ? "pn-cena pn-cena-society" : "pn-cena"}>
      <div className="pn-cena-arte">
        <picture>
          <source
            srcSet={`/cena/${tipo}-larga.avif 1408w, /cena/${tipo}-larga-2x.avif 2200w`}
            sizes="(max-width: 55.99rem) 32rem, clamp(80rem, 100vw, 100rem)"
            type="image/avif"
          />
          <img src={`/cena/${tipo}-larga.webp`} alt="" fetchPriority="high" decoding="async" />
        </picture>
        {children}
      </div>
    </div>
  );
}
