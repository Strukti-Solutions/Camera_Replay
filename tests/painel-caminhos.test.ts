import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { caminhoDaAgenda } from "@/app/painel/reservas/caminho";

test("o endereço antigo leva para a Agenda com os mesmos parâmetros", () => {
  expect(caminhoDaAgenda({})).toBe("/painel");
  expect(caminhoDaAgenda({ dia: "2026-12-30", quadra: "abc" })).toBe("/painel?dia=2026-12-30&quadra=abc");
  expect(caminhoDaAgenda({ dia: ["2026-12-30", "2026-12-31"], busca: "Ana Sá", mes: undefined })).toBe("/painel?dia=2026-12-30&dia=2026-12-31&busca=Ana+S%C3%A1");
});

test.each(["app/painel/quadras/[id]/actions.ts", "app/painel/fotos/actions.ts", "app/admin/arenas/[id]/actions.ts", "app/admin/arenas/[id]/fotos-actions.ts"])("%s recarrega também a lista de quadras", (arquivo) => {
  const texto = readFileSync(arquivo, "utf8"), vezes = (caminho: string) => texto.split(`revalidatePath("${caminho}")`).length - 1;
  expect(vezes("/painel")).toBeGreaterThan(0);
  expect(vezes("/painel/quadras")).toBe(vezes("/painel"));
});

test("salvar a arena recarrega o painel inteiro: os campos e o nome no topo mostram o que foi salvo", () => {
  expect(readFileSync("app/painel/arena/actions.ts", "utf8")).toContain('revalidatePath("/painel", "layout")');
  // O React só lê o defaultValue de um <select> na montagem: sem a key, a UF volta para a antiga.
  expect(readFileSync("app/painel/arena/formulario.tsx", "utf8")).toMatch(/<select[^>]* key=\{e\?\.uf \?\? ""\}/);
});

// A Agenda virou a tela de abertura: é o que a arena nova vê primeiro.
test.each([
  ["app/painel/page.tsx", ['titulo="Nenhuma quadra cadastrada"', "A Strukti cadastra as quadras da sua arena."]],
  ["app/painel/quadras/page.tsx", ["Nenhuma quadra cadastrada. A Strukti cadastra as quadras da sua arena."]],
])("%s, sem quadra, diz quem cadastra", (tela, textos) => {
  const fonte = readFileSync(tela, "utf8");
  for (const texto of textos) expect(fonte).toContain(texto);
});
