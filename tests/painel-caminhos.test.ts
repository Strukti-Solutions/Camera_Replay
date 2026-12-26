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
  expect(readFileSync("app/painel/arena/formulario.tsx", "utf8")).toMatch(/<select[^>]* key=\{campos\.uf\}/);
});

// A Agenda virou a tela de abertura: é o que a arena nova vê primeiro.
test("a Agenda, sem quadra, diz quem cadastra", () => {
  const fonte = readFileSync("app/painel/page.tsx", "utf8");
  for (const texto of ['titulo="Nenhuma quadra cadastrada"', "A Strukti cadastra as quadras da sua arena."]) expect(fonte).toContain(texto);
});

test("o QR fica na Arena, e todo o resto da tela fica fora do papel", () => {
  expect(readFileSync("app/painel/quadras/page.tsx", "utf8")).not.toMatch(/Qr/);
  const ler = (arquivo: string) => readFileSync(`app/painel/arena/${arquivo}`, "utf8").replace(/\s+/g, " ");
  // Os dados, a folha ao lado das fotos e o "Sair": só a folha não tem nao-imprimir.
  expect(ler("page.tsx")).toMatch(/pn-corpo"> <section className="[^"]*nao-imprimir"[^>]*>((?!<\/section>).)*<\/section> <div className="pn-duas"> <QrDaArena [^>]*\/> <div className="nao-imprimir"> <GaleriaDoDono [^>]*\/> <\/div> <\/div> (\{\/\*[^*]*\*\/\} )?<form action=\{sairAction\} className="pn-sair nao-imprimir">((?!<\/form>).)*<\/form> <\/div> <\/main>/);
  // E, em volta da folha, o título, as duas frases e o botão.
  expect(ler("qr.tsx")).toMatch(/<h2 [^>]*className="nao-imprimir"/);
  expect(ler("qr.tsx")).toMatch(/<div className="pn-qr"> <div className="[^"]*nao-imprimir">((?!<\/div>).)*<ImprimirQr \/> <\/div> <div className="folha-qr">/);
});
