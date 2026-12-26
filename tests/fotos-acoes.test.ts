import { beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/app/lib/db";
import { FOTOS_MAX_ARENA, listarFotos, reservarFoto } from "@/app/lib/fotos";
import { apagarFotoAction, capaFotoAction, enviarFotosAction, moverFotoAction } from "@/app/painel/fotos/actions";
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

test("se outro aparelho encheu a arena, o envio recusado também recarrega: a tela não fica em 9 de 10", async () => {
  for (let i = fotos.length; i < FOTOS_MAX_ARENA; i++) expect((await reservarFoto(db, m.arenaId, null, "image/jpeg", 1000)).ok).toBe(true);
  const mais = new FormData();
  mais.set("foto", new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "quadra.jpg"));
  expect(await enviarFotosAction({ erro: null, enviadas: 0, versao: 0 }, mais)).toEqual({ erro: "A arena já tem 10 fotos.", enviadas: 0, versao: 1 });
  expect(m.recarregadas).toEqual(TELAS);
});
