import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const CSS = readFileSync("app/painel/painel.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const GLOBAL = readFileSync("app/globals.css", "utf8");
const TELAS = (readdirSync("app/painel", { recursive: true }) as string[]).filter((a) => a.endsWith(".tsx")).map((a) => readFileSync(join("app/painel", a), "utf8")).join("\n");
const semEstilo = (classes: string[], css: string) => classes.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(css));

// A home nova levou embora estilos que a agenda do dono ainda usava.
test("as classes hm-* da agenda do dono têm estilo em globals.css", () => {
  const pagina = readFileSync("app/painel/page.tsx", "utf8");
  expect(semEstilo([...new Set(pagina.match(/\bhm-[a-z-]+/g) ?? [])], GLOBAL)).toEqual([]);
});

test("o que o painel usa da home tem estilo em globals.css: home.css só carrega na home", () => {
  expect(semEstilo(["topo-sobre", "qh-miniatura"], GLOBAL)).toEqual([]);
  expect(GLOBAL).toContain("@keyframes topo-escurece");
});

test("toda classe pn-* das telas tem estilo em painel.css", () => {
  const usadas = [...new Set(TELAS.match(/\bpn-[a-z0-9-]+/g) ?? [])];
  expect(usadas).toContain("pn-casca");
  expect(semEstilo(usadas, CSS)).toEqual([]);
});

test("painel.css não alcança nenhuma outra tela: todo seletor passa por uma classe pn-*", () => {
  const regras = CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const seletores = [...regras.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith("@"));
  expect(seletores.flatMap((s) => s.split(/,(?![^(]*\))/)).filter((s) => !s.includes(".pn-"))).toEqual([]);
});

// Tudo o que painel.css diz de um seletor, já sem quebras de linha.
const regra = (seletor: string) =>
  [...CSS.matchAll(/([^{};]+)\{([^{}]*)\}/g)].filter(([, s]) => s.split(",").some((x) => x.replace(/\s+/g, " ").trim() === seletor)).map(([, , r]) => r.replace(/\s+/g, " ").trim()).join(" ");

// Na Agenda a confirmação é position: absolute (globals.css): sozinha ela não abre espaço embaixo.
test.each([".ag-cx", ".ag-grupo-topo"])("a confirmação aberta em %s rola até passar do menu de baixo", (onde) => {
  const espaco = regra(`.pn-corpo ${onde} .confirmar-caixa::after`);
  for (const parte of ["position: absolute", "top: 100%", "var(--abas-altura)"]) expect(espaco).toContain(parte);
});

test("no celular, a confirmação de Bloquear o dia todo se prende ao grupo, não ao botão: não sai pela esquerda", () => {
  expect(regra(".pn-corpo .ag-grupo-topo")).toContain("position: relative");
  expect(regra(".pn-corpo .ag-grupo-topo .confirmar")).toContain("position: static");
});

test("na página larga, cartões e lances ficam lado a lado", () => {
  for (const lista of [".cartoes", ".lances"]) expect(regra(`.pn-corpo ${lista}`)).toContain("grid-template-columns: repeat(auto-fill");
});

test("nome de quadra comprido e sem espaço quebra em vez de alargar a página", () => {
  for (const s of ["h3", ".ag-cx > strong", ".confirmar-caixa > p"]) expect(regra(`.pn-corpo ${s}`)).toContain("overflow-wrap: anywhere");
  // Só a pergunta: na caixa inteira, o texto dos botões sai partido ("Bloque / ar").
  expect(regra(".pn-corpo .confirmar-caixa")).not.toContain("overflow-wrap");
});

test("tema escuro automático e escolhido têm as mesmas variáveis", () => {
  const limpo = (r: RegExp) => r.exec(CSS)?.[1].replace(/\s+/g, " ").trim();
  const automatico = limpo(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-tema="claro"\]\) \.pn-casca \{([^}]*)\}/);
  expect(automatico).toContain("--");
  expect(limpo(/:root\[data-tema="escuro"\] \.pn-casca \{([^}]*)\}/)).toBe(automatico);
});

// Sem rolagem, a linha do tempo não anda e o que vale é o fundo de base.
test("numa tela que cabe inteira, o topo continua transparente sobre a cena", () => {
  const rolando = /@supports \(animation-timeline: scroll\(\)\)[\s\S]*?\.topo-sobre \{([^}]*)\}/.exec(GLOBAL)?.[1];
  expect(rolando).toContain("background: transparent");
  expect(GLOBAL).toMatch(/@keyframes topo-escurece \{\s*to \{\s*background: rgb\(8 18 29 \/ 0\.94\);/);
});

test("botão cheio continua cheio com o ponteiro em cima: .botao:hover trocaria só o fundo, e o texto sumiria", () => {
  const semHover = ["botao-cheio", "botao-perigo-cheio"].filter((c) => !new RegExp(`\\.${c}:hover\\s*\\{\\s*background:`).test(GLOBAL));
  expect(semHover).toEqual([]);
});
