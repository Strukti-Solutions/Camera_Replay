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
