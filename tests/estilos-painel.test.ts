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

test("tema escuro automático e escolhido têm as mesmas variáveis", () => {
  const limpo = (r: RegExp) => r.exec(CSS)?.[1].replace(/\s+/g, " ").trim();
  const automatico = limpo(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-tema="claro"\]\) \.pn-casca \{([^}]*)\}/);
  expect(automatico).toContain("--");
  expect(limpo(/:root\[data-tema="escuro"\] \.pn-casca \{([^}]*)\}/)).toBe(automatico);
});
