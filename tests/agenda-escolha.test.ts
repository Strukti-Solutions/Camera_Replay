import { expect, test } from "vitest";
import { BLOQUEIO_MAX_HORARIOS } from "@/app/lib/reservas";
import { aoReceber, comEscolha, dadosDaBarra, lerEscolha, livresDoDia, LIVRES_MAX, NADA, tocar, type Escolha } from "@/app/painel/agenda/escolha";
import type { Bloco } from "@/app/painel/agenda/quadro";

const b = (quadraId: string, inicio: number, tipo: Bloco["tipo"] = "livre", mais: Partial<Bloco> = {}): Bloco => ({
  chave: tipo === "livre" || tipo === "vago" ? `${quadraId}.${inicio}-${inicio + 60}` : `${tipo}-${inicio}`, tipo, quadraId, inicio, fim: inicio + 60, tempo: "futuro", titulo: "Rafael Moura", centavos: 22000, online: true, ...mais,
});
const BLOCOS = [b("c1", 960, "vago", { tempo: "passado" }), b("c1", 1080), b("c1", 1140, "reserva"), b("c1", 1200, "bloqueio", { titulo: "manutenção" }), b("c1", 1260), b("c1", 1320), b("c2", 1260)];
const [VAGO, L18, RESERVA, BLOQUEIO, L21, L22, OUTRA] = BLOCOS;
const DOIS: Escolha = { tipo: "livres", quadraId: "c1", chaves: [L21.chave, L22.chave] };
const TELA = { volta: "/painel", dia: "2027-01-14" };
const ler = (p: { reserva?: string; cancelar?: boolean; livres?: string }, blocos = BLOCOS) => lerEscolha({ dia: TELA.dia, reserva: null, cancelar: false, livres: null, ...p }, blocos);
const barra = (e: Escolha, blocos = BLOCOS) => dadosDaBarra(e, blocos, [{ id: "c1", nome: "Campo 1" }, { id: "c2", nome: "Areia 1" }], "hoje");

test("lê a escolha da URL e descarta o que não vale", () => {
  expect(ler({ reserva: RESERVA.chave, cancelar: true })).toEqual({ tipo: "item", chave: "reserva-1140", cancelando: true });
  expect(ler({ reserva: BLOQUEIO.chave, cancelar: true })).toEqual({ tipo: "item", chave: "bloqueio-1200", cancelando: false });
  for (const nada of [{}, { reserva: "de outra arena" }, { reserva: L18.chave }, { livres: "c9.2027-01-14.1080-1140" }, { livres: "c1" }, { livres: "c1.2027-01-14" }, { livres: "..-." }]) expect(ler(nada)).toEqual(NADA);
  // repetido, ocupado e inventado saem; o resto fica, em ordem
  expect(ler({ livres: "c1.2027-01-14.1320-1380.1260-1320.1260-1320.1140-1200.1-2" })).toEqual(DOIS);
});

test("livres de outro dia não viram escolha: o endereço de hoje, aberto amanhã, já é o de amanhã", () => {
  expect([ler({ livres: "c1.2027-01-13.1260-1320" }), ler({ livres: "c1.1260-1320" })]).toEqual([NADA, NADA]);
});

test("no máximo 48 livres por vez", () => {
  const muitos = Array.from({ length: 60 }, (_, i) => b("c1", i * 20, "livre", { chave: `c1.${i * 20}-${i * 20 + 20}`, fim: i * 20 + 20 }));
  const todos = livresDoDia("c1", muitos);
  expect([LIVRES_MAX, todos.tipo === "livres" && todos.chaves.length]).toEqual([BLOQUEIO_MAX_HORARIOS, 48]);
  expect(ler({ livres: `c1.2027-01-14.${muitos.map((m) => `${m.inicio}-${m.fim}`).join(".")}` }, muitos)).toEqual(todos);
  expect(tocar(todos, muitos[59], muitos)).toEqual(todos);
  expect([barra(tocar(NADA, muitos[0], muitos), muitos), barra(todos, muitos)]).toMatchObject([{ todos: "Escolher os 48 primeiros livres do dia" }, { todos: null }]);
});

test("tocar: soma na mesma quadra, recomeça em outra, tira ao repetir", () => {
  expect(tocar(tocar(NADA, L22, BLOCOS), L21, BLOCOS)).toEqual(DOIS);
  expect(tocar(DOIS, OUTRA, BLOCOS)).toEqual({ tipo: "livres", quadraId: "c2", chaves: [OUTRA.chave] });
  expect(tocar(DOIS, L22, BLOCOS)).toEqual({ ...DOIS, chaves: [L21.chave] });
  expect(tocar(DOIS, RESERVA, BLOCOS)).toEqual({ tipo: "item", chave: RESERVA.chave, cancelando: false });
  expect(tocar({ tipo: "item", chave: RESERVA.chave, cancelando: true }, RESERVA, BLOCOS)).toEqual(NADA);
  expect(tocar(DOIS, VAGO, BLOCOS)).toEqual(DOIS);
});

test("a escolha vira endereço e volta igual", () => {
  const noite = { ...TELA, volta: "/painel?periodo=noite" };
  expect(comEscolha(TELA, DOIS)).toBe("/painel?livres=c1.2027-01-14.1260-1320.1320-1380");
  expect(ler({ livres: "c1.2027-01-14.1260-1320.1320-1380" })).toEqual(DOIS);
  expect(comEscolha(noite, { tipo: "item", chave: "r1", cancelando: true })).toBe("/painel?periodo=noite&reserva=r1&cancelar=1");
  expect([comEscolha(noite, NADA), comEscolha(TELA, NADA)]).toEqual(["/painel?periodo=noite", "/painel"]);
});

test("dados novos do servidor: mantém a escolha, tira o que sumiu e nunca a leva para outro dia", () => {
  expect(aoReceber({ ...TELA, escolha: DOIS }, { ...TELA, inicial: NADA }, BLOCOS)).toEqual(DOIS);
  expect(aoReceber({ ...TELA, escolha: DOIS }, { ...TELA, inicial: NADA }, BLOCOS.filter((x) => x !== L21))).toEqual({ ...DOIS, chaves: [L22.chave] });
  expect(aoReceber({ ...TELA, escolha: DOIS }, { ...TELA, dia: "2027-01-15", inicial: DOIS }, BLOCOS)).toEqual(NADA); // virou meia-noite
  expect(aoReceber({ ...TELA, escolha: DOIS }, { dia: "2027-01-15", volta: "/painel?dia=2027-01-15", inicial: NADA }, BLOCOS)).toEqual(NADA);
});

test("textos da barra", () => {
  const cancelando: Escolha = { tipo: "item", chave: RESERVA.chave, cancelando: true };
  expect(barra(cancelando)).toEqual({
    tipo: "reserva", id: "reserva-1140", quadraId: "c1", nome: "Rafael Moura", onde: "Campo 1, hoje das 19h às 20h", valor: "R$ 220", pagamento: "pago online", pode: true, situacao: null, cancelando: true,
    pergunta: "Cancelar a reserva de Rafael Moura?", aviso: "Os R$ 220 pagos online voltam inteiros para o jogador. O horário fica livre e o jogador recebe um e-mail.",
  });
  const naArena = (tempo: Bloco["tempo"]) => barra(cancelando, [b("c1", 1140, "reserva", { online: false, tempo })]);
  expect(naArena("futuro")).toMatchObject({ pagamento: "a receber na arena", pode: true, situacao: null, aviso: "O horário fica livre e o jogador recebe um e-mail." });
  expect(naArena("andamento")).toMatchObject({ pagamento: "a receber na arena", pode: false, situacao: "Em andamento" });
  expect(naArena("passado")).toMatchObject({ pagamento: "na arena", pode: false, situacao: "Já terminou" });
  expect(barra(ler({ reserva: BLOQUEIO.chave }))).toEqual({ tipo: "bloqueio", id: "bloqueio-1200", quadraId: "c1", nome: "manutenção", onde: "Campo 1, hoje das 20h às 21h. Bloqueado por você.", pode: true });
  expect(barra(DOIS)).toEqual({ tipo: "livres", quadraId: "c1", nome: "2 horários livres", onde: "Campo 1, hoje das 21h às 23h", valor: "R$ 440", botao: "Bloquear 2 horários", todos: "Escolher os 3 livres do dia", h: ["1260-1320", "1320-1380"] });
  expect(barra(ler({ livres: "c1.2027-01-14.1080-1140.1260-1320" }))).toMatchObject({ onde: "Campo 1, hoje das 18h às 19h e das 21h às 22h" });
  expect(barra(livresDoDia("c2", BLOCOS))).toMatchObject({ nome: "1 horário livre", botao: "Bloquear horário", todos: null });
  expect(barra(NADA)).toBeNull();
});
