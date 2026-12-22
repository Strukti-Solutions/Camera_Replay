import { expect, test } from "vitest";
import {
  diasDoQuadro, eixoDoQuadro, JANELA_DIAS, janelaDoQuadro, lerPeriodo, lerReplay, linhasDoQuadro, livresPorPeriodo,
  periodoPadrao, tipoDeQuadra, type QuadraDoQuadro,
} from "../app/quadro-home";

// Segunda-feira, 21/12/2026, 19h30 em São Paulo.
const AGORA = new Date("2026-12-21T22:30:00Z");

const horario = (diaSemana: number, inicio: number, fim: number, precoCentavos = 9000) => ({
  id: `${diaSemana}-${inicio}`, diaSemana, inicio, fim, precoCentavos,
});
const TODOS = [0, 1, 2, 3, 4, 5, 6];

function quadra(p: Partial<QuadraDoQuadro> = {}): QuadraDoQuadro {
  return {
    id: "q1", nome: "Quadra 1", esporte: "Society", replay: false,
    arena: { nome: "Arena Sol", slug: "arena-sol-aaaaaaaaaaaaaaaaaaaa", local: "Meireles" },
    horarios: TODOS.flatMap((d) => [horario(d, 540, 600), horario(d, 1080, 1140), horario(d, 1140, 1200), horario(d, 1200, 1260)]),
    ocupados: [],
    ...p,
  };
}

test("a janela tem 10 dias a partir de hoje", () => {
  expect(JANELA_DIAS).toBe(10);
  expect(janelaDoQuadro(AGORA)).toEqual({ de: "2026-12-21", ate: "2026-12-30" });
});

test("dias com nome, número e horários livres; o que já começou não conta", () => {
  const dias = diasDoQuadro([quadra()], AGORA);
  expect(dias).toHaveLength(10);
  expect(dias[0]).toEqual({ valor: "2026-12-21", nome: "hoje", numero: 21, extenso: "Segunda-feira, 21 de dezembro", livres: 1 });
  expect(dias[1]).toMatchObject({ nome: "amanhã", numero: 22, livres: 4 });
  expect(dias[2]).toMatchObject({ nome: "qua", numero: 23 });
});

test("reserva tira o horário da conta e risca o bloco", () => {
  const ocupados = [{ inicio: new Date("2026-12-22T21:00:00Z"), fim: new Date("2026-12-22T22:00:00Z") }];
  const q = quadra({ ocupados });
  expect(diasDoQuadro([q], AGORA)[1].livres).toBe(3);
  const [l] = linhasDoQuadro([q], "2026-12-22", "noite", AGORA);
  expect(l.horarios.map((h) => [h.inicio, h.livre])).toEqual([[1080, false], [1140, true], [1200, true]]);
});

test("período: lê só os três valores e o padrão é a noite, se houver vaga", () => {
  expect(lerPeriodo("tarde")).toBe("tarde");
  expect(lerPeriodo(["manha", "x"])).toBe("manha");
  expect(lerPeriodo("madrugada")).toBeNull();
  expect(livresPorPeriodo([quadra()], "2026-12-22", AGORA)).toEqual({ manha: 1, tarde: 0, noite: 3 });
  expect(periodoPadrao({ manha: 1, tarde: 0, noite: 3 })).toBe("noite");
  expect(periodoPadrao({ manha: 1, tarde: 0, noite: 0 })).toBe("manha");
  expect(periodoPadrao({ manha: 0, tarde: 0, noite: 0 })).toBe("noite");
});

test("replay só liga com 1", () => {
  expect(lerReplay("1")).toBe(true);
  expect(lerReplay("sim")).toBe(false);
  expect(lerReplay(undefined)).toBe(false);
});

test("linhas: só quadra com horário no período; vaga primeiro, depois replay, depois nome", () => {
  const lotada = quadra({
    id: "lotada", arena: { nome: "AAA", slug: "a", local: null }, replay: true,
    ocupados: [{ inicio: new Date("2026-12-22T20:00:00Z"), fim: new Date("2026-12-23T02:00:00Z") }],
  });
  const so_manha = quadra({ id: "manha", horarios: TODOS.map((d) => horario(d, 540, 600)) });
  const comum = quadra({ id: "comum", arena: { nome: "BBB", slug: "b", local: null } });
  const comReplay = quadra({ id: "replay", arena: { nome: "ZZZ", slug: "z", local: null }, replay: true });
  const linhas = linhasDoQuadro([lotada, so_manha, comum, comReplay], "2026-12-22", "noite", AGORA);
  expect(linhas.map((l) => l.id)).toEqual(["replay", "comum", "lotada"]);
});

test("quadra sem esporte cadastrado: o desenho sai do nome", () => {
  const [l] = linhasDoQuadro([quadra({ nome: "Quadra 2 — Areia", esporte: "" })], "2026-12-22", "noite", AGORA);
  expect(l.tipo).toBe("beach");
});

test("eixo cobre do primeiro ao último horário, em horas cheias", () => {
  const q = quadra({ horarios: TODOS.flatMap((d) => [horario(d, 1110, 1200), horario(d, 1290, 1380)]) });
  const linhas = linhasDoQuadro([q], "2026-12-22", "noite", AGORA);
  expect(eixoDoQuadro(linhas)).toEqual({ de: 1080, ate: 1380, horas: [1080, 1140, 1200, 1260, 1320] });
  expect(eixoDoQuadro([])).toBeNull();
});

test("tipo da quadra pelo esporte escrito pelo dono", () => {
  expect(tipoDeQuadra("Society")).toBe("society");
  expect(tipoDeQuadra("Futsal")).toBe("society");
  expect(tipoDeQuadra("")).toBe("society");
  expect(tipoDeQuadra("Beach Tennis")).toBe("beach");
  expect(tipoDeQuadra("VÔLEI de praia")).toBe("volei");
  expect(tipoDeQuadra("Futevôlei")).toBe("volei");
  expect(tipoDeQuadra("Padel")).toBe("padel");
});
