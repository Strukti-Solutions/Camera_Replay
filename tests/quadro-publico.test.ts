import { expect, test } from "vitest";
import { novoBanco } from "./db";
import { criarArena, criarBotao, criarCamera, criarHorariosDeHora, criarQuadra } from "./fixtures";
import { quadrasDoQuadro } from "../app/lib/quadro-publico";
import { criarContaJogador } from "../app/lib/jogadores";
import { criarReserva } from "../app/lib/reservas";
import type { Db } from "../app/lib/db";

const TODOS = [0, 1, 2, 3, 4, 5, 6];
// Segunda-feira, 21/12/2026, 10h em São Paulo.
const AGORA = new Date("2026-12-21T13:00:00Z");
const JANELA = { de: "2026-12-21", ate: "2026-12-30" };

async function quadraCom(db: Db, arenaId: string, nome: string, esporte: string) {
  const q = await criarQuadra(db, arenaId);
  await db.query("update quadras set nome = $2, esporte = $3 where id = $1", [q.id, nome, esporte]);
  await criarHorariosDeHora(db, arenaId, q.id, TODOS, 18, 20, 9000);
  return q;
}

test("traz quadras de arenas ativas com horários, sem nada privado", async () => {
  const db = await novoBanco();
  const a = await criarArena(db, "Arena Sol");
  await db.query("update arenas set endereco_bairro = 'Meireles', endereco_cidade = 'Fortaleza' where id = $1", [a.id]);
  const q = await quadraCom(db, a.id, "Quadra 1", "Society");
  const suspensa = await criarArena(db, "Arena Lua");
  await quadraCom(db, suspensa.id, "Quadra 1", "Society");
  await db.query("update arenas set status_assinatura = 'suspensa' where id = $1", [suspensa.id]);

  const r = await quadrasDoQuadro(db, JANELA);
  expect(r).toHaveLength(1);
  expect(Object.keys(r[0]).sort()).toEqual(["arena", "esporte", "horarios", "id", "nome", "ocupados", "replay"]);
  expect(r[0]).toMatchObject({
    id: q.id, nome: "Quadra 1", esporte: "Society", replay: false,
    arena: { nome: "Arena Sol", slug: a.slug, local: "Meireles" },
  });
  expect(r[0].horarios).toHaveLength(14);
  expect(r[0].ocupados).toEqual([]);
});

test("replay só com câmera e botão ativo; nada da câmera sai", async () => {
  const db = await novoBanco();
  const a = await criarArena(db);
  const com = await quadraCom(db, a.id, "Com", "Society");
  const sem = await quadraCom(db, a.id, "Sem botão", "Society");
  const revogado = await quadraCom(db, a.id, "Revogado", "Society");
  const c1 = await criarCamera(db, a.id, com.id);
  await criarBotao(db, a.id, com.id, c1.id);
  await criarCamera(db, a.id, sem.id);
  const c3 = await criarCamera(db, a.id, revogado.id);
  const b3 = await criarBotao(db, a.id, revogado.id, c3.id);
  await db.query("update botoes set revogado_em = now() where id = $1", [b3.id]);

  const r = await quadrasDoQuadro(db, JANELA);
  expect(Object.fromEntries(r.map((x) => [x.nome, x.replay]))).toEqual({ Com: true, "Sem botão": false, Revogado: false });
  expect((await quadrasDoQuadro(db, { ...JANELA, replay: true })).map((x) => x.nome)).toEqual(["Com"]);
  const json = JSON.stringify(r);
  expect(json).not.toContain("SN0001");
  expect(json).not.toContain(c1.id);
  expect(json).not.toMatch(/credenciais|token/i);
});

test("busca por endereço, nome ou esporte e filtro de esporte valem por quadra", async () => {
  const db = await novoBanco();
  const a = await criarArena(db, "Arena São João");
  await quadraCom(db, a.id, "Um", "Society");
  await quadraCom(db, a.id, "Dois", "Futevôlei");
  const nomes = async (f: { busca?: string; esporte?: string }) =>
    (await quadrasDoQuadro(db, { ...JANELA, ...f })).map((x) => x.nome);
  expect(await nomes({ busca: "sao joao" })).toEqual(["Dois", "Um"]);
  expect(await nomes({ busca: "futevolei" })).toEqual(["Dois"]);
  expect(await nomes({ esporte: "society" })).toEqual(["Um"]);
  expect(await nomes({ busca: "50%" })).toEqual([]);
});

test("reservas confirmadas entram como ocupado, sem dizer de quem", async () => {
  const db = await novoBanco();
  const a = await criarArena(db);
  const q = await quadraCom(db, a.id, "Quadra 1", "Society");
  const outra = await quadraCom(db, a.id, "Quadra 2", "Society");
  const j = await criarContaJogador(db, { nome: "Fulana", email: "fulana@exemplo.invalid", senha: "senha-de-teste-1", aceitouTermos: true });
  const { rows } = await db.query<{ id: string }>("select id from jogadores limit 1");
  expect(j.ok).toBe(true);
  const criada = await criarReserva(db, rows[0].id, { quadraId: q.id, dia: "2026-12-22", inicio: 1080, qtd: 1 }, AGORA);
  expect(criada.ok).toBe(true);

  const r = await quadrasDoQuadro(db, JANELA);
  const de = (id: string) => r.find((x) => x.id === id)!;
  expect(de(q.id).ocupados).toEqual([{ inicio: new Date("2026-12-22T21:00:00Z"), fim: new Date("2026-12-22T22:00:00Z") }]);
  expect(de(outra.id).ocupados).toEqual([]);
  expect(JSON.stringify(r)).not.toContain("Fulana");
});

test("janela malformada não toca o banco", async () => {
  const espiao = { query: () => { throw new Error("não devia consultar"); } } as unknown as Db;
  expect(await quadrasDoQuadro(espiao, { de: "x", ate: "2026-12-30" })).toEqual([]);
});
