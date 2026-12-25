import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import config from "@/next.config";

// Como o Next aplica: valem todas as regras que casam com o caminho, e a última ganha.
async function politica(caminho: string): Promise<string | undefined> {
  const regras = await config.headers!();
  const casa = (source: string) => new RegExp(`^${source.replace("/:path*", "(?:/.*)?")}$`).test(caminho);
  return regras.filter((r) => casa(r.source)).flatMap((r) => r.headers).filter((h) => h.key === "Referrer-Policy").at(-1)?.value;
}

// Todas as páginas, lidas das pastas: página nova entra na conta sozinha.
const PAGINAS = readdirSync("app", { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /(^|\/)page\.tsx$/.test(f))
  .map((f) => ({ arquivo: `app/${f}`, caminho: `/${f.replace(/\/?page\.tsx$/, "").replace(/\[\w+\]/g, "abc")}` }));

test("nenhuma tela manda o próprio endereço para outro site", async () => {
  expect(PAGINAS.map((p) => p.caminho)).toEqual(expect.arrayContaining(["/", "/a/abc", "/entrar", "/painel/quadras/abc"]));
  for (const { caminho } of PAGINAS) {
    expect(["no-referrer", "same-origin", "strict-origin"], caminho).toContain(await politica(caminho));
  }
});

// Com no-referrer o navegador manda "Origin: null" no envio sem JavaScript (ou antes
// de ele carregar), e o Next responde 500: entrar, reservar e cancelar não funcionariam.
test("os formulários funcionam sem JavaScript em todas as telas", async () => {
  for (const { arquivo, caminho } of PAGINAS) {
    expect.soft(await politica(caminho), caminho).not.toBe("no-referrer");
    // O metadata da página ganha do cabeçalho.
    expect.soft(readFileSync(arquivo, "utf8"), arquivo).not.toMatch(/referrer:\s*["']no-referrer/);
  }
});

// O link do e-mail leva o token no endereço: daqui sai só a origem do site, nunca o
// endereço, nem em pedidos ao próprio site.
test("o token de redefinir senha não sai no Referer", async () => {
  expect(await politica("/redefinir-senha")).toBe("strict-origin");
});
