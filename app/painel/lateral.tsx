"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { irmaosAtrasDoMapa } from "@/app/componentes/mapa-arenas-calculo";
import { IconeFechar } from "./icones";

const FOCAVEIS = 'button:not(:disabled), input:not(:disabled, [type="hidden"]), select:not(:disabled), [href]';

// Um painel por cima da página: à direita no computador, na tela inteira no celular. Enquanto
// ele está aberto, o que ficou atrás não recebe foco nem leitor de tela. Quem abriu é que
// devolve o foco ao botão, depois que ele sai.
export function PainelLateral({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const sombra = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLElement>(null);
  const apertouNaSombra = useRef(false);
  const idTitulo = useId();

  useEffect(() => {
    painel.current?.focus();
    const atras = sombra.current
      ? irmaosAtrasDoMapa<Element>(sombra.current, document.body).filter((el) => !el.hasAttribute("inert"))
      : [];
    for (const el of atras) el.setAttribute("inert", "");
    return () => {
      for (const el of atras) el.removeAttribute("inert");
    };
  }, []);

  // Esc fecha; Tab dá a volta dentro do painel.
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        aoFechar();
      } else if (e.key === "Tab" && painel.current) {
        const itens = painel.current.querySelectorAll<HTMLElement>(FOCAVEIS);
        const primeiro = itens[0], ultimo = itens[itens.length - 1], ativo = document.activeElement;
        const volta = e.shiftKey ? ativo === primeiro || ativo === painel.current : ativo === ultimo;
        if (!volta) return;
        e.preventDefault();
        (e.shiftKey ? ultimo : primeiro).focus();
      }
    }
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  // Só fecha se o clique começou e terminou na sombra: arrastar a seleção de um campo para fora
  // do painel não é pedir para fechar.
  return (
    <div
      ref={sombra}
      className="pn-sombra nao-imprimir"
      onPointerDown={(e) => {
        apertouNaSombra.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && apertouNaSombra.current) aoFechar();
      }}
    >
      <section ref={painel} className="pn-lateral" role="dialog" aria-modal="true" aria-labelledby={idTitulo} tabIndex={-1}>
        <div className="pn-lateral-cabeca">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="pn-fechar" aria-label="Fechar" onClick={aoFechar}>
            <IconeFechar />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
