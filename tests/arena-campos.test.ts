import { expect, test } from "vitest";
import { validarEndereco } from "@/app/lib/arena-dono";
import { camposDoForm, camposSalvos } from "@/app/painel/arena/campos";

const ENDERECO = { rua: "Rua das Palmeiras", numero: "120", bairro: "", cidade: "Fortaleza", uf: "CE", cep: "60000000" };

test("o CEP salvo aparece com o traço, e salvar sem mexer em nada não vira endereço novo", () => {
  const campos = camposSalvos("Arena Um", ENDERECO);
  expect(campos).toEqual({ nome: "Arena Um", ...ENDERECO, cep: "60000-000" });
  // Um endereço diferente do salvo tira a arena do mapa até a próxima localização.
  expect(validarEndereco(campos)).toEqual({ ok: true, endereco: ENDERECO });
});

test("arena sem endereço: só o nome vem preenchido", () => {
  expect(camposSalvos("Arena Nova", null)).toEqual({ nome: "Arena Nova", rua: "", numero: "", bairro: "", cidade: "", uf: "", cep: "" });
});

test("o que foi escrito volta como estava, com espaços e erros; o que não veio fica vazio", () => {
  const form = new FormData();
  for (const [nome, valor] of Object.entries({ nome: " Arena  Um ", rua: "Rua Digitada", numero: "12-A", cidade: "Fortaleza", uf: "SP", cep: "123" })) form.set(nome, valor);
  form.set("bairro", new File(["x"], "x.txt"));
  form.set("arenaId", "outra");
  expect(camposDoForm(form)).toEqual({ nome: " Arena  Um ", rua: "Rua Digitada", numero: "12-A", bairro: "", cidade: "Fortaleza", uf: "SP", cep: "123" });
});
