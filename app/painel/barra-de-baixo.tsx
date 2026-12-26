"use client";

import { useEffect, useLayoutEffect, type ReactNode, type RefObject } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { MiniaturaDaQuadra } from "@/app/componentes/miniatura-quadra";

// A barra escura do horário escolhido, que sobe embaixo da tela na Agenda e na quadra.

type Peca = RefObject<HTMLElement | null>;

// O teclado do celular cobre a página sem encolhê-la, e a barra ficaria atrás dele: com um
// campo dela em foco, ela sobe o que falta. A volta só vem quando o teclado fecha, nunca no
// toque que tira o foco do campo: o botão fugiria do dedo.
function useAcimaDoTeclado(barra: Peca) {
  useEffect(() => {
    const vista = window.visualViewport, el = barra.current;
    if (!vista || !el) return;
    let subiu = 0;
    const acompanhar = () => {
      const escrevendo = document.activeElement instanceof HTMLInputElement && el.contains(document.activeElement);
      const coberto = subiu + el.getBoundingClientRect().bottom - (vista.offsetTop + vista.height);
      subiu = escrevendo ? Math.max(0, Math.round(coberto)) : 0;
      el.style.setProperty("--teclado", `${subiu}px`);
    };
    vista.addEventListener("resize", acompanhar);
    vista.addEventListener("scroll", acompanhar);
    return () => {
      vista.removeEventListener("resize", acompanhar);
      vista.removeEventListener("scroll", acompanhar);
    };
  }, [barra]);
}

export const jeitoDeRolar = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");

// A barra nunca tampa o bloco escolhido: se tampar, a página rola só a diferença.
export function destampar(bloco: Element, barra: Element) {
  const falta = bloco.getBoundingClientRect().bottom + 8 - barra.getBoundingClientRect().top;
  if (falta > 0) window.scrollBy({ top: falta, behavior: jeitoDeRolar() });
}

// A página sabe a altura da barra, para o foco e a âncora pararem acima dela (painel.css).
// Ela também cresce sem a escolha mudar (uma mensagem de erro, a tela que gira), e o bloco
// `aVista` continua sem ser tampado.
export function useAlturaDaBarra(barra: Peca, aVista: Peca, aberta: boolean) {
  useLayoutEffect(() => {
    const el = barra.current, pagina = el?.closest("main");
    if (!aberta || !el || !pagina) return;
    let altura = 0;
    const medir = () => {
      altura = el.offsetHeight;
      pagina.style.setProperty("--barra-altura", `${altura}px`);
    };
    medir();
    const olho = new ResizeObserver(() => {
      if (el.offsetHeight > altura && aVista.current) destampar(aVista.current, el);
      medir();
    });
    olho.observe(el);
    return () => {
      olho.disconnect();
      pagina.style.removeProperty("--barra-altura");
    };
  }, [aberta, barra, aVista]);
}

export function BarraDeBaixo({ ref, tipo, children }: { ref: Peca; tipo: TipoDeQuadra; children: ReactNode }) {
  useAcimaDoTeclado(ref);
  return (
    <section ref={ref} className="pn-barra nao-imprimir" aria-label="Horário escolhido">
      <div className="pn-barra-miolo">
        <span className="pn-mini">
          <MiniaturaDaQuadra tipo={tipo} />
        </span>
        {children}
      </div>
    </section>
  );
}
