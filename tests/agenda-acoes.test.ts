import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/app/lib/db";
import { diasDisponiveis } from "@/app/lib/disponibilidade";
import type { MensagemEmail } from "@/app/lib/email";
import { criarContaJogador } from "@/app/lib/jogadores";
import { bloquearHorarios, criarReserva } from "@/app/lib/reservas";
import { bloquearAction, cancelarReservaDonoAction, removerBloqueioAction } from "@/app/painel/agenda/actions";
import { novoBanco } from "./db";
import { criarArena, criarHorariosDeHora, criarQuadra } from "./fixtures";

// `depois` guarda o que a ação deixa para depois da resposta; `emails`, o que sairia pelo Gmail.
const m = vi.hoisted(() => ({ arenaId: "", db: null as unknown, depois: [] as (() => unknown)[], emails: [] as MensagemEmail[] }));
vi.mock("@/app/painel/sessao-atual", () => ({ exigirSessao: async () => ({ arenaId: m.arenaId }) }));
vi.mock("@/app/lib/pool", () => ({ poolCompartilhado: () => m.db }));
vi.mock("@/app/lib/email", () => ({ criarEnvioEmail: () => async (e: MensagemEmail) => void m.emails.push(e) }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void m.depois.push(f) }));
vi.mock("next/navigation", () => ({ redirect: (url: string, tipo?: string) => { throw new Error(`REDIRECT ${tipo} ${url}`); } }));

const ZERO = { erro: null, campo: null, motivo: "" }, VOLTA = "/painel?periodo=noite";
const form = (campos: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
let db: Db, arenaA: string, arenaB: string, quadraId: string, dia: string, jogadorId: string;

// A ação lê o relógio do servidor; por isso o dia usado fica 3 à frente de hoje.
beforeEach(async () => {
  db = await novoBanco();
  arenaA = (await criarArena(db, "A")).id;
  arenaB = (await criarArena(db, "B")).id;
  quadraId = (await criarQuadra(db, arenaA)).id;
  await criarHorariosDeHora(db, arenaA, quadraId, [0, 1, 2, 3, 4, 5, 6], 18, 22, 22000);
  dia = diasDisponiveis(new Date())[3].valor;
  const j = await criarContaJogador(db, { nome: "Rafael Moura", email: "rafael@exemplo.com", senha: "senha-de-teste-1", aceitouTermos: true });
  if (!j.ok) throw new Error(j.erro);
  jogadorId = j.jogadorId;
  Object.assign(m, { arenaId: arenaA, db, depois: [], emails: [] });
  vi.stubEnv("ASAAS_API_KEY", ""); // nenhum teste fala com o Asaas
});
afterEach(() => vi.unstubAllEnvs());
async function reservar(inicio: number): Promise<string> {
  const r = await criarReserva(db, jogadorId, { quadraId, dia, inicio, qtd: 1 }, new Date());
  if (!r.ok) throw new Error(r.erro);
  return r.reservaId;
}

test("cancelar volta para a mesma tela; outra arena ou repetição não finge sucesso e devolve o texto", async () => {
  const reservaId = await reservar(1080), pedido = form({ reservaId, motivo: "Chuva", volta: VOLTA });
  const recusa = { erro: "Não foi possível cancelar. A reserva já começou ou não existe mais.", campo: null, motivo: "Chuva" };
  m.arenaId = arenaB;
  expect(await cancelarReservaDonoAction(ZERO, pedido)).toEqual(recusa);
  m.arenaId = arenaA;
  await expect(cancelarReservaDonoAction(ZERO, pedido)).rejects.toThrow(`REDIRECT replace ${VOLTA}&ok=cancelada`);
  expect(await cancelarReservaDonoAction(ZERO, pedido)).toEqual(recusa);
  expect(await cancelarReservaDonoAction(ZERO, form({ reservaId, motivo: "x".repeat(121), volta: VOLTA }))).toMatchObject({ erro: "O motivo pode ter até 120 caracteres.", campo: "motivo" });
});

test("cancelar reserva paga online: a devolução fica pedida e o jogador é avisado, com o motivo", async () => {
  const reservaId = await reservar(1080);
  await db.query("update reservas set pagamento = 'online', asaas_pagamento_id = 'pay_1' where id = $1", [reservaId]);
  await expect(cancelarReservaDonoAction(ZERO, form({ reservaId, motivo: "Chuva", volta: VOLTA }))).rejects.toThrow("REDIRECT");
  // Sem o Asaas configurado, a devolução fica pendente para a Strukti.
  expect((await db.query("select estorno from reservas where id = $1", [reservaId])).rows).toEqual([{ estorno: "pendente" }]);
  for (const f of m.depois) await f();
  expect(m.emails).toMatchObject([{ para: "rafael@exemplo.com", texto: expect.stringContaining("Motivo: Chuva") }]);
});

test("bloquear pede o motivo no campo, pula o que um jogador tomou e guarda o texto no erro", async () => {
  const base = { quadraId, dia, volta: VOLTA, h: ["1080-1140", "1140-1200"] };
  expect(await bloquearAction(ZERO, form({ ...base, motivo: "  " }))).toEqual({ erro: "Escreva o motivo para bloquear", campo: "motivo", motivo: "" });
  expect(await bloquearAction(ZERO, form({ ...base, h: [], motivo: "Aula" }))).toEqual({ erro: "Escolha os horários para bloquear.", campo: null, motivo: "Aula" });
  await reservar(1080);
  // Nenhum deu: a barra continua aberta com o motivo, em vez de um aviso de sucesso.
  expect(await bloquearAction(ZERO, form({ ...base, h: ["1080-1140"], motivo: "Aula" }))).toEqual({ erro: "Nenhum horário bloqueado. 1 pulado (já ocupado ou começado).", campo: null, motivo: "Aula" });
  await expect(bloquearAction(ZERO, form({ ...base, motivo: "Aula" }))).rejects.toThrow(`REDIRECT replace ${VOLTA}&bloqueados=1&pulados=1`);
});

test("desbloquear: volta suspeita cai na Agenda, e a segunda vez explica", async () => {
  await bloquearHorarios(db, arenaA, { quadraId, dia, horarios: [{ inicio: 1080, fim: 1140 }], motivo: "Aula" }, new Date());
  const { rows } = await db.query<{ id: string }>("select id from reservas where tipo = 'bloqueio'");
  const pedido = form({ reservaId: rows[0].id, volta: "https://evil.com" });
  await expect(removerBloqueioAction(ZERO, pedido)).rejects.toThrow("REDIRECT replace /painel?ok=desbloqueado");
  expect(await removerBloqueioAction(ZERO, pedido)).toMatchObject({ erro: "Não foi possível remover. O bloqueio já começou ou não existe mais." });
});
