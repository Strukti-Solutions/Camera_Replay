import { expect, test } from "vitest";
import config from "@/next.config";

// Como o Next aplica: valem todas as regras que casam com o caminho, e a última ganha.
async function politica(caminho: string): Promise<string | undefined> {
  const regras = await config.headers!();
  const casa = (source: string) => new RegExp(`^${source.replace("/:path*", "(?:/.*)?")}$`).test(caminho);
  return regras.filter((r) => casa(r.source)).flatMap((r) => r.headers).filter((h) => h.key === "Referrer-Policy").at(-1)?.value;
}

test("nenhuma tela manda o próprio endereço para outro site", async () => {
  for (const caminho of ["/", "/a/abc", "/minhas-reservas", "/admin", "/painel", "/painel/quadras/abc"]) {
    expect(["no-referrer", "same-origin"], caminho).toContain(await politica(caminho));
  }
});

// Com no-referrer o navegador manda "Origin: null" no envio sem JavaScript (ou antes
// de ele carregar), e o Next responde 500: cancelar, bloquear e salvar não funcionariam.
test("os formulários do painel funcionam sem JavaScript", async () => {
  expect(await politica("/painel")).toBe("same-origin");
  expect(await politica("/painel/quadras/abc")).toBe("same-origin");
});
