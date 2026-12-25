"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECOES, secaoAtiva, type Secao } from "./secoes";

const ICONES: Record<Secao, ReactNode> = {
  agenda: <path d="M4 6.5h16v13H4zM4 10.5h16M8 4v4M16 4v4" />,
  quadras: <path d="M3 5.5h18v13H3zM12 5.5v13M3 9.5h3v5H3M21 9.5h-3v5h3" />,
  arena: (
    <>
      <path d="M12 21c-2-4-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-4.5 7-6.5 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
};

// Menu do celular: as três telas no polegar, presas embaixo. No computador vale
// o NavegacaoPainel; o CSS mostra só um dos dois.
export function MenuDeBaixo() {
  const ativa = secaoAtiva(usePathname() ?? "");
  return (
    <nav aria-label="Painel" className="pn-menu nao-imprimir">
      <ul>
        {SECOES.map((s) => (
          <li key={s.id}>
            <Link href={s.href} aria-current={s.id === ativa ? "page" : undefined}>
              <svg
                width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
              >
                {ICONES[s.id]}
              </svg>
              {s.nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
