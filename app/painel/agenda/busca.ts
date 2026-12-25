import { hojeLocal } from "@/app/lib/disponibilidade";
import type { ItemAgenda } from "@/app/lib/reservas";
import { normalizar } from "@/app/lib/texto-busca";
import { dasAs, diaNaBarra, textoValor } from "../textos";
import { faixaDoDono } from "./dias";
import { minutosDoItem, periodoDoInicio, quemCancelou } from "./quadro";
import { hrefAgenda } from "./url";

// A busca por jogador e a volta para a aba. Sem banco: a tela de busca também usa no navegador.

export type Achada = { id: string; quadraId: string; jogador: string; onde: string; situacao: string; href: string | null };

const MINUTO = 60_000;

// O mínimo de letras da consulta (BUSCA_MIN em app/lib/reservas.ts), contado como ela conta.
export const buscaCurta = (termo: string) => normalizar(termo).length < 2;

export function contagemDaBusca(total: number): string {
  if (total === 0) return "Nenhuma reserva com esse nome. Confira a grafia ou busque só pelo primeiro nome.";
  return total === 1 ? "1 reserva encontrada" : `${total} reservas encontradas, da mais nova para a mais antiga`;
}

// Página depois da última mostra a última.
export async function paginaDaBusca<T extends { total: number }>(buscar: (pagina: number) => Promise<T>, pedida: number, porPagina: number) {
  const achado = await buscar(pedida);
  const paginas = Math.max(1, Math.ceil(achado.total / porPagina));
  return pedida <= paginas ? { ...achado, pagina: pedida, paginas } : { ...(await buscar(paginas)), pagina: paginas, paginas };
}

// `href` abre o dia com a reserva escolhida, no período em que ela começa. Cancelada só
// abre o dia; reserva mais velha que o calendário não tem para onde ir.
export function achadas(itens: ItemAgenda[], quadra: string | null, agora: Date): Achada[] {
  const { de, ate } = faixaDoDono(agora);
  return itens.map((i) => {
    const horario = minutosDoItem(i);
    const { dia } = horario;
    const cancelada = i.situacao === "cancelada";
    const escolhida = cancelada ? {} : { periodo: periodoDoInicio(horario.inicio), reserva: i.id };
    return {
      id: i.id,
      quadraId: i.quadraId,
      jogador: i.jogador ?? "Conta apagada",
      onde: `${i.quadra}, ${diaNaBarra(dia, agora)}, ${dasAs(horario)}`,
      situacao: cancelada ? quemCancelou(i) : `${textoValor(i.totalCentavos ?? 0)} ${i.pagamento === "online" ? "pago online" : "na arena"}`,
      href: dia < de || dia > ate ? null : hrefAgenda({ dia, quadra, ...escolhida }, hojeLocal(agora)),
    };
  });
}

export function deveRecarregar(saiuEm: number | null, agora: number): boolean {
  return saiuEm !== null && agora - saiuEm >= MINUTO;
}
