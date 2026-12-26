import type { ReactNode } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";

// A quadra à noite da home, parada: esta é uma tela de trabalho, aberta várias vezes ao
// dia. A imagem é enfeite; `children` são os avisos por cima dela. `perto` é a da tela de
// uma quadra: menor e à direita, com a câmera e o botão inteiros.
export function CenaParada({ tipo, perto = false, children }: { tipo: TipoDeQuadra; perto?: boolean; children?: ReactNode }) {
  const classes = ["pn-cena", tipo === "society" && "pn-cena-society", perto && "pn-cena-perto"];
  return (
    <div className={classes.filter(Boolean).join(" ")}>
      <div className="pn-cena-arte">
        <picture>
          <source
            srcSet={`/cena/${tipo}-larga.avif 1408w, /cena/${tipo}-larga-2x.avif 2200w`}
            sizes={perto ? "(max-width: 55.99rem) 32rem, 46.2rem" : "(max-width: 55.99rem) 32rem, clamp(80rem, 100vw, 100rem)"}
            type="image/avif"
          />
          <img src={`/cena/${tipo}-larga.webp`} alt="" fetchPriority="high" decoding="async" />
        </picture>
        {children}
      </div>
    </div>
  );
}
