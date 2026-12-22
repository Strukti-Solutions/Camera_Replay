import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

// A home nova levou embora estilos que a agenda do dono ainda usava.
test("as classes hm-* da agenda do dono têm estilo em globals.css", () => {
  const pagina = readFileSync("app/painel/reservas/page.tsx", "utf8");
  const css = readFileSync("app/globals.css", "utf8");
  const classes = [...new Set(pagina.match(/\bhm-[a-z-]+/g) ?? [])];
  expect(classes.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(css))).toEqual([]);
});
