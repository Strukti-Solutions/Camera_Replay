import { expect, test } from "vitest";
import { instanteDoMinuto } from "@/app/lib/disponibilidade";
import type { ItemAgenda } from "@/app/lib/reservas";
import { achadas, buscaCurta, contagemDaBusca, deveRecarregar, paginaDaBusca } from "@/app/painel/agenda/busca";

const AGORA = new Date("2027-01-14T22:20:00Z");
const item = (dia: string, mais: Partial<ItemAgenda> = {}): ItemAgenda => ({
  id: "r1", tipo: "reserva", quadraId: "c1", quadra: "Campo 1", esporte: "", inicio: new Date(instanteDoMinuto(dia, 1080)), fim: new Date(instanteDoMinuto(dia, 1140)), situacao: "confirmada",
  jogador: "Juliana", totalCentavos: 22000, motivo: null, canceladaPor: null, motivoCancelamento: null, futura: true, pagamento: "online", ...mais,
});

test("contagem", () => {
  expect([contagemDaBusca(26), contagemDaBusca(1), contagemDaBusca(0)]).toEqual([
    "26 reservas encontradas, da mais nova para a mais antiga", "1 reserva encontrada", "Nenhuma reserva com esse nome. Confira a grafia ou busque só pelo primeiro nome.",
  ]);
});

test("cada reserva achada, com o caminho para o dia", () => {
  const cancelada = { situacao: "cancelada", canceladaPor: "jogador" };
  const lista = [item("2027-01-14"), item("2027-01-15", { totalCentavos: 16000, pagamento: "arena" }), item("2027-01-10", cancelada), item("2026-09-30")];
  expect(achadas(lista, "c1", AGORA).map((a) => [a.onde, a.situacao, a.href])).toEqual([
    ["Campo 1, hoje, das 18h às 19h", "R$ 220 pago online", "/painel?periodo=noite&quadra=c1&reserva=r1"],
    ["Campo 1, amanhã, das 18h às 19h", "R$ 160 na arena", "/painel?dia=2027-01-15&periodo=noite&quadra=c1&reserva=r1"],
    ["Campo 1, domingo, 10 de janeiro, das 18h às 19h", "Cancelada pelo jogador", "/painel?dia=2027-01-10&quadra=c1"],
    ["Campo 1, quarta, 30 de setembro, das 18h às 19h", "R$ 220 pago online", null],
  ]);
});

test("menos de 2 letras é curta, contando como o banco conta", () => {
  expect(["J", " j ", "Jo", "é", "%", "Zé"].map(buscaCurta)).toEqual([true, true, false, true, true, false]);
});

test("página depois da última mostra a última", async () => {
  const pedidas: number[] = [];
  const buscar = async (pagina: number) => {
    pedidas.push(pagina);
    return { itens: [`página ${pagina}`], total: 26 };
  };
  expect(await paginaDaBusca(buscar, 2, 10)).toEqual({ itens: ["página 2"], total: 26, pagina: 2, paginas: 3 });
  expect(await paginaDaBusca(buscar, 99, 10)).toEqual({ itens: ["página 3"], total: 26, pagina: 3, paginas: 3 });
  expect(pedidas).toEqual([2, 99, 3]);
  expect(await paginaDaBusca(async () => ({ total: 0 }), 1, 10)).toEqual({ total: 0, pagina: 1, paginas: 1 });
});

test("volta para a aba: só depois de 1 minuto fora", () => {
  expect([deveRecarregar(null, 100_000), deveRecarregar(40_001, 100_000), deveRecarregar(40_000, 100_000)]).toEqual([false, false, true]);
});
