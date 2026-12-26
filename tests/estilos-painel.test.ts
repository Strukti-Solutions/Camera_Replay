import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const CSS = readFileSync("app/painel/painel.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const GLOBAL = readFileSync("app/globals.css", "utf8");
const TELAS = (readdirSync("app/painel", { recursive: true }) as string[]).filter((a) => a.endsWith(".tsx")).map((a) => readFileSync(join("app/painel", a), "utf8")).join("\n");
const semEstilo = (classes: string[], css: string) => classes.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(css));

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

test("nome de arena, quadra ou esporte comprido e sem espaço quebra em vez de alargar a página", () => {
  for (const s of [".pn-corpo h3", ".pn-abertura-linha", ".pn-planta h2", ".pn-planta-dados", ".pn-esporte", ".pn-qr .folha-quadra"])
    expect(regra(s), s).toContain("overflow-wrap: anywhere");
  // O da folha do QR quebra também no papel: a regra não pode ser só da tela.
  const semTela = CSS.replace(/@media screen \{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  expect(semTela).toMatch(/\.pn-qr \.folha-quadra \{\s*overflow-wrap: anywhere;/);
});

// A faixa de cima não vai para o papel; subindo como na tela, o painel começaria fora da folha.
test("no papel, o painel começa no alto da folha", () => {
  expect(CSS).toMatch(/@media print \{(?:[^{}]*\{[^{}]*\})*\s*\.pn-painel \{\s*margin-top: 0;/);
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

test("com a barra aberta, o foco do teclado para acima dela em toda a página, pela altura que a tela mede", () => {
  expect(CSS).toMatch(/\.pn-tela:has\(\.pn-barra\) :is\([^)]*\):not\(\.pn-barra \*\) \{\s*scroll-margin-bottom: calc\(var\(--barra-altura\) \+/);
  expect(TELAS).toContain('setProperty("--barra-altura"');
  const naRegra = /\.pn-tela:has\(\.pn-barra\) :is\(([^)]*)\)/.exec(CSS)?.[1].split(", ");
  const usadas = ["button", "input", "select", "textarea", "summary"].filter((t) => new RegExp(`<${t}\\b`).test(TELAS));
  expect(naRegra).toEqual(expect.arrayContaining(["a", ...usadas]));
  expect(CSS).toMatch(/\.pn-tela:has\(\.pn-barra\) \.pn-bloco \{\s*scroll-margin-top: clamp\([^;]*var\(--barra-altura\)/); // sobe menos quando falta altura
});

test("o contorno do foco aparece mesmo num título que corta o texto e num bloco que já tem anel", () => {
  expect(regra(".pn-quem h3")).toContain("overflow: hidden");
  expect(regra(".pn-quem .pn-nome:focus-visible::after")).toContain("outline: 3px solid var(--foco)");
  expect(regra(".pn-escolhido .pn-bloco:focus-visible")).toContain("outline-offset: 7px");
});

test("botão cheio continua cheio com o ponteiro em cima: .botao:hover trocaria só o fundo, e o texto sumiria", () => {
  const semHover = ["botao-cheio", "botao-perigo-cheio"].filter((c) => !new RegExp(`\\.${c}:hover\\s*\\{\\s*background:`).test(GLOBAL));
  expect(semHover).toEqual([]);
});

test("em tela baixa, de qualquer largura, a barra não passa do topo: rola por dentro", () => {
  expect(CSS).toMatch(/@media \(max-height: 24rem\) \{[^@]*\.pn-barra-miolo \{\s*max-height: calc\(100dvh - var\(--topo-altura\)\);[^}]*overflow-y: auto;/);
  expect(CSS).toMatch(/\.pn-barra-miolo \{[^}]*padding: 0\.75rem 1\.5rem calc\(0\.75rem \+ env\(safe-area-inset-bottom, 0px\)\);/);
});
