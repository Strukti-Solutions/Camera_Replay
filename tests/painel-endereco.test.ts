import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// O Next toma por navegação a troca de endereço que não leva o estado dele, e joga fora a resposta
// da ação que estiver a caminho: a tela diz "Foto enviada." sem a foto. A Agenda pode: não troca
// nada com uma ação a caminho, e pede de novo a atualização que se perder (vigia.ts).
test("só a Agenda troca o endereço sem levar o estado do Next", () => {
  const arquivos = (readdirSync("app/painel", { recursive: true }) as string[]).filter((a) => /\.tsx?$/.test(a));
  const semEstado = arquivos.filter((a) => /(?:push|replace)State\((?!window\.history\.state,)/.test(readFileSync(join("app/painel", a), "utf8")));
  expect(semEstado.map((a) => a.replaceAll("\\", "/"))).toEqual(["agenda/agenda-viva.tsx"]);
});
