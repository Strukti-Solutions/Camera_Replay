import { beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/app/lib/db";
import { listarFotos, reservarFoto } from "@/app/lib/fotos";
import { apagarFotoAction, capaFotoAction, moverFotoAction } from "@/app/painel/fotos/actions";
import { novoBanco } from "./db";
import { criarArena } from "./fixtures";

const m = vi.hoisted(() => ({ arenaId: "", db: null as unknown, recarregadas: [] as string[] }));
vi.mock("@/app/painel/sessao-atual", () => ({ exigirSessao: async () => ({ arenaId: m.arenaId }) }));
vi.mock("@/app/lib/pool", () => ({ poolCompartilhado: () => m.db }));
vi.mock("@/app/lib/r2", () => ({ lerConfigR2: () => ({}), criarR2: () => ({ apagar: async () => {} }) }));
vi.mock("next/cache", () => ({ revalidatePath: (caminho: string) => void m.recarregadas.push(caminho) }));

const TELAS = ["/painel", "/painel/quadras", "/painel/arena", "/painel/quadras/[id]"];
const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
};
let db: Db, fotos: string[];

beforeEach(async () => {
  db = await novoBanco();
  const arenaId = (await criarArena(db)).id;
  Object.assign(m, { arenaId, db, recarregadas: [] });
  fotos = [];
  for (let i = 0; i < 3; i++) {
    const r = await reservarFoto(db, arenaId, null, "image/jpeg", 1000);
    if (!r.ok) throw new Error(r.erro);
    fotos.push(r.id);
  }
});
const naTela = async () => (await listarFotos(db, m.arenaId, null)).map((f) => f.id);
async function telasRecarregadas(acao: () => Promise<unknown>) {
  m.recarregadas = [];
  await acao();
  return m.recarregadas;
}

test("mover e usar como capa mudam a ordem e recarregam as telas com fotos", async () => {
  expect(await telasRecarregadas(() => moverFotoAction(form({ fotoId: fotos[0], direcao: "1" })))).toEqual(TELAS);
  expect(await naTela()).toEqual([fotos[1], fotos[0], fotos[2]]);
  expect(await telasRecarregadas(() => capaFotoAction(form({ fotoId: fotos[2] })))).toEqual(TELAS);
  expect(await naTela()).toEqual([fotos[2], fotos[1], fotos[0]]);
});

// A tela só oferece o que dá para fazer: se nada mudou, ela mostrava uma ordem que já não valia.
test("se outro aparelho apagou a foto ou já mudou a ordem, a tela recarrega e mostra o que vale", async () => {
  expect(await apagarFotoAction({ erro: null }, form({ fotoId: fotos[1] }))).toEqual({ erro: null });
  const sumida = { fotoId: fotos[1] };
  expect(await telasRecarregadas(() => moverFotoAction(form({ ...sumida, direcao: "1" })))).toEqual(TELAS);
  expect(await telasRecarregadas(() => capaFotoAction(form(sumida)))).toEqual(TELAS);
  expect(await telasRecarregadas(() => apagarFotoAction({ erro: null }, form(sumida)))).toEqual(TELAS);
  expect(await telasRecarregadas(() => moverFotoAction(form({ fotoId: fotos[2], direcao: "1" })))).toEqual(TELAS);
  expect(await naTela()).toEqual([fotos[0], fotos[2]]);
});
