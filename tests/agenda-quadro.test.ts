import { expect, test } from "vitest";
import { instanteDoMinuto } from "@/app/lib/disponibilidade";
import type { ItemAgenda } from "@/app/lib/reservas";
import * as q from "@/app/painel/agenda/quadro";

const HOJE = "2027-01-14"; // quinta
const as = (minuto: number) => new Date(instanteDoMinuto(HOJE, minuto));
const AGORA = as(1160); // 19h20
type Slots = [number, number][];
const quadra = (id: string, slots: Slots = []) => ({ id, nome: id, horarios: slots.map(([inicio, fim]) => ({ id: `${id}${inicio}`, diaSemana: 4, inicio, fim, precoCentavos: 22000 })) });
const item = (quadraId: string, inicio: number, fim: number, mais: Partial<ItemAgenda> = {}): ItemAgenda => ({
  id: `${quadraId}-${inicio}`, tipo: "reserva", quadraId, quadra: quadraId, esporte: "Society", inicio: as(inicio), fim: as(fim), situacao: "confirmada", jogador: "Rafael Moura",
  totalCentavos: 22000, motivo: null, canceladaPor: null, motivoCancelamento: null, futura: inicio > 1160, pagamento: "online", ...mais,
});
const blocos = (itens: ItemAgenda[], slots: Slots = [], minuto = 1160) => q.blocosDoDia(itens, [quadra("Campo 1", slots)], HOJE, as(minuto));
const resumo = (bs: q.Bloco[]) => bs.map((b) => `${b.tipo} ${b.inicio}-${b.fim} ${b.tempo}`);
const horas = (de: number, ate: number): Slots => Array.from({ length: (ate - de) / 60 }, (_, i) => [de + i * 60, de + i * 60 + 60]);

test("blocos do dia: reserva, vago e livre; cancelada e outra quadra ficam fora", () => {
  const itens = [item("Campo 1", 1080, 1140), item("Campo 1", 1200, 1260, { situacao: "cancelada" }), item("Outra", 1200, 1260)];
  expect(resumo(blocos(itens, [[1020, 1080], [1080, 1140], [1140, 1200], [1200, 1260], [1380, 1440]])))
    .toEqual(["vago 1020-1080 passado", "reserva 1080-1140 passado", "vago 1140-1200 andamento", "livre 1200-1260 futuro", "livre 1380-1440 futuro"]);
});

test("dia que passou mostra só o que aconteceu", () => {
  const amanha = new Date(AGORA.getTime() + 86_400_000);
  expect(resumo(q.blocosDoDia([item("Campo 1", 1080, 1140)], [quadra("Campo 1", [[1140, 1200]])], HOJE, amanha))).toEqual(["reserva 1080-1140 passado"]);
});

test("reserva feita nos horários antigos não sobrepõe os de agora", () => {
  expect(resumo(blocos([item("Campo 1", 1230, 1290)], [[1200, 1260], [1260, 1320], [1320, 1380]]))).toEqual(["reserva 1230-1290 futuro", "livre 1320-1380 futuro"]);
});

test.each<[string, number, Slots, number, number]>([
  ["8h20", 500, [], 480, 840],
  ["17h40", 1060, [], 1020, 1380],
  ["19h20", 1160, [], 1140, 1440],
  ["19h20, com jogo das 18h às 19h30", 1160, [[1080, 1170]], 1110, 1440],
  ["23h30", 1410, [], 1380, 1440],
])("Agora às %s", (_, minuto, jogos, de, ate) => {
  expect(q.janelaDoPeriodo("agora", blocos(jogos.map(([a, b]) => item("Campo 1", a, b)), [], minuto), minuto)).toEqual({ de, ate });
});

test.each<[string, number, Slots, q.PeriodoAgenda]>([
  ["19h20, com livres à noite", 1160, horas(960, 1380), "agora"],
  ["19h20, só um vago em andamento", 1160, [[1140, 1200]], "agora"],
  ["8h20, primeiro horário às 16h", 500, horas(960, 1380), "tarde"],
  ["23h, só teve manhã", 1380, horas(480, 720), "manha"],
  ["19h20, dia sem nada", 1160, [], "noite"],
])("hoje abre certo: %s", (_, minuto, slots, esperado) => {
  expect(q.periodoQueAbre(blocos([], slots, minuto), minuto)).toBe(esperado);
});

test("outro dia abre em noite, tarde ou manhã; com reserva na URL, no período dela", () => {
  const vespera = (slots: Slots) => q.blocosDoDia([], [quadra("Campo 1", slots)], HOJE, new Date(AGORA.getTime() - 86_400_000));
  expect([horas(840, 1200), horas(480, 960), horas(480, 720), []].map((s) => q.periodoQueAbre(vespera(s), null))).toEqual(["noite", "tarde", "manha", "noite"]);
  const dia = blocos([item("Campo 1", 840, 900)], horas(1200, 1320));
  const mostra = (periodo: q.PeriodoAgenda | null, reserva: string | null) => q.periodoMostrado({ periodo, reserva }, dia, 1160);
  expect([mostra(null, "Campo 1-840"), mostra("noite", "Campo 1-840"), mostra(null, "de outra arena"), mostra(null, null)]).toEqual(["tarde", "noite", "agora", "agora"]);
});

test("escolher uma reserva à vista não troca o período da tela", () => {
  const dia = blocos([item("Campo 1", 840, 900), item("Campo 1", 1200, 1260)], horas(1260, 1320));
  expect([null, "Campo 1-1200", "Campo 1-840"].map((reserva) => q.periodoMostrado({ periodo: null, reserva }, dia, 1160))).toEqual(["agora", "agora", "tarde"]);
});

test("item que passa da virada aparece nos dois períodos e conta em um", () => {
  const b = blocos([item("Campo 1", 1050, 1140)], [], 600);
  expect([q.blocosDoPeriodo("tarde", b, 600).length, q.blocosDoPeriodo("noite", b, 600).length]).toEqual([1, 1]);
  expect(q.reservasPorPeriodo(b)).toEqual({ manha: 0, tarde: 1, noite: 0 });
});

test("horas do quadro, régua, bloco cortado e parte já jogada", () => {
  const b = blocos([item("Campo 1", 1080, 1170), item("Campo 1", 1170, 1260)]);
  const eixo = q.eixoDaAgenda("agora", q.blocosDoPeriodo("agora", b, 1160), q.janelaDoPeriodo("agora", b, 1160));
  expect(eixo).toEqual({ de: 1110, ate: 1260 });
  expect(q.eixoDaAgenda("noite", [], { de: 1080, ate: 1440 })).toEqual({ de: 1080, ate: 1440 });
  expect(q.marcasDaRegua(eixo, 1160)).toEqual([1200]); // 19h some: a linha do agora está a 20 minutos
  expect(q.marcasDaRegua({ de: 1080, ate: 1260 }, null)).toEqual([1080, 1140, 1200]);
  expect(q.trecho(b[0], eixo, 1160)).toEqual({ de: 1110, ate: 1170, cortado: true, feito: 50 / 60 });
});

test("horários curtos: linha em sequência no computador, hora mais alta no celular", () => {
  const de = (minutos: number) => blocos([item("Campo 1", 1080, 1080 + minutos)], [], 0), seis = { de: 1080, ate: 1440 }, doze = { de: 720, ate: 1440 };
  expect([q.linhaEmSequencia(de(60), seis), q.linhaEmSequencia(de(30), seis), q.linhaEmSequencia(de(60), doze), q.linhaEmSequencia([], seis)]).toEqual([false, true, true, false]);
  expect([60, 45, 40, 30, 15].map((d) => q.alturaDaHora(de(d), seis))).toEqual([68, 68, 74, 98, 196]);
});

test("resumo da cabeça", () => {
  const b = (tipo: q.Bloco["tipo"], inicio: number, tempo: q.Tempo = "futuro"): q.Bloco => ({ chave: "x", tipo, quadraId: "q", inicio, fim: inicio + 60, tempo, titulo: "", centavos: 0, online: false });
  const nove = Array.from({ length: 9 }, () => b("reserva", 1080)), livres = [b("livre", 1200), b("livre", 1260), b("livre", 1320)];
  expect(q.resumoDoQuadro("noite", [...nove, ...livres], false)).toBe("9 reservas e 3 horários livres à noite");
  expect(q.resumoDoQuadro("noite", nove, false)).toBe("9 reservas, nenhum horário livre à noite");
  expect(q.resumoDoQuadro("noite", livres, false)).toBe("Nenhuma reserva e 3 horários livres à noite");
  expect(q.resumoDoQuadro("tarde", [b("bloqueio", 780), b("vago", 840, "passado")], false)).toBe("Nenhuma reserva nem horário livre à tarde");
  expect(q.resumoDoQuadro("manha", [], false)).toBe("Sem horários de manhã");
  expect([q.resumoDoQuadro("noite", nove, true), q.resumoDoQuadro("noite", [], true)]).toEqual(["9 reservas à noite", "Nenhuma reserva à noite"]);
  expect(q.resumoDoQuadro("agora", [b("reserva", 1080, "passado"), b("reserva", 1140, "andamento"), b("livre", 1200)], false)).toBe("1 reserva e 1 horário livre nas próximas horas");
});

test("nome de cada bloco para leitor de tela, com o valor certo", () => {
  const b = blocos([
    item("Campo 1", 1020, 1080, { pagamento: "arena", jogador: "Conta apagada" }), item("Campo 1", 1080, 1140), item("Campo 1", 1200, 1260, { pagamento: "arena" }),
    item("Campo 1", 1260, 1320, { tipo: "bloqueio", jogador: null, motivo: "manutenção", totalCentavos: null, pagamento: null }),
  ], [[1140, 1200], [1380, 1440]]);
  expect(b.map((x) => q.textosDoBloco(x, "Campo 1").nome)).toEqual([
    "Conta apagada, Campo 1, 17h às 18h, R$ 220 na arena", "Rafael Moura, Campo 1, 18h às 19h, R$ 220 pago", "Vago, Campo 1, 19h às 20h",
    "Rafael Moura, Campo 1, 20h às 21h, Receber R$ 220", "Bloqueado: manutenção, Campo 1, 21h às 22h", "Livre, Campo 1, 23h às 24h, R$ 220",
  ]);
});

test("título, ordem das quadras e canceladas", () => {
  expect([q.tituloDaAgenda(16, HOJE, AGORA), q.tituloDaAgenda(1, "2027-01-15", AGORA), q.tituloDaAgenda(0, "2027-01-22", AGORA)]).toEqual(["16 reservas hoje", "1 reserva amanhã", "Nenhuma reserva em 22 de janeiro"]);
  expect(q.emOrdemDeNome([{ nome: "Campo 10" }, { nome: "areia 1" }, { nome: "Campo 2" }]).map((x) => x.nome)).toEqual(["areia 1", "Campo 2", "Campo 10"]);
  const c = { situacao: "cancelada" };
  const itens = [item("Areia 1", 1080, 1140, { ...c, canceladaPor: "jogador" }), item("Areia 1", 960, 1020, { ...c, canceladaPor: "dono", motivoCancelamento: "Chuva" }), item("Areia 1", 1200, 1260), item("Areia 1", 1260, 1320, { ...c, tipo: "bloqueio" })];
  expect(q.canceladasDoDia(itens)).toEqual([
    { id: "Areia 1-960", jogador: "Rafael Moura", onde: "Areia 1, das 16h às 17h", motivo: "Cancelada pela arena: Chuva" },
    { id: "Areia 1-1080", jogador: "Rafael Moura", onde: "Areia 1, das 18h às 19h", motivo: "Cancelada pelo jogador" },
  ]);
});
