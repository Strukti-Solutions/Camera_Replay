"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECOES, secaoAtiva } from "./secoes";

// Menu do topo, no computador. No celular vale o MenuDeBaixo. aria-current
// marca a seção atual (para leitor de tela e para o destaque visual).
export function NavegacaoPainel() {
  const ativa = secaoAtiva(usePathname() ?? "");
  return (
    <nav aria-label="Painel" className="pn-nav">
      <ul>
        {SECOES.map((s) => (
          <li key={s.id}>
            <Link href={s.href} aria-current={s.id === ativa ? "page" : undefined}>
              {s.nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
