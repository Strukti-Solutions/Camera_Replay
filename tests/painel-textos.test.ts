import { expect, test } from "vitest";
import { aPartirDe, comMaiuscula, dasAs, desde, diaNaBarra, diaNaFrase, intervaloAs, juntar, mesEmTexto, momento, plural, textoValor } from "@/app/painel/textos";

const AGORA = new Date("2027-01-14T22:20:00Z"); // quinta, 14/1, 19h20 em Brasília

test("valor, plural, lista e intervalo", () => {
  expect([textoValor(22000), textoValor(22050), textoValor(2916000)]).toEqual(["R$ 220", "R$ 220,50", "R$ 29.160"]);
  expect([plural(1, "reserva", "reservas"), plural(16, "reserva", "reservas")]).toEqual(["1 reserva", "16 reservas"]);
  expect([mesEmTexto("2027-03"), comMaiuscula(mesEmTexto("2027-01"))]).toEqual(["março", "Janeiro"]);
  expect([juntar(["a"]), juntar(["a", "b"]), juntar(["a", "b", "c"])]).toEqual(["a", "a e b", "a, b e c"]);
  expect([intervaloAs({ inicio: 1080, fim: 1140 }), dasAs({ inicio: 1160, fim: 1440 }), dasAs({ inicio: 60, fim: 120 })]).toEqual(["18h às 19h", "das 19h20 às 24h", "da 1h às 2h"]);
  expect([aPartirDe({ aPartirDe: 14000, porHora: true }), aPartirDe({ aPartirDe: 21050, porHora: false }), aPartirDe({ aPartirDe: null, porHora: false })])
    .toEqual(["a partir de R$ 140/h", "a partir de R$ 210,50", null]);
});

test.each([
  ["2027-01-13", "ontem", "ontem"],
  ["2027-01-14", "hoje", "hoje"],
  ["2027-01-15", "amanhã", "amanhã"],
  ["2027-01-16", "no sábado", "sábado, 16 de janeiro"],
  ["2027-01-20", "na quarta", "quarta, 20 de janeiro"],
  ["2027-01-21", "em 21 de janeiro", "quinta, 21 de janeiro"],
  ["2027-01-12", "em 12 de janeiro", "terça, 12 de janeiro"],
])("dia %s na frase e na barra", (dia, frase, barra) => {
  expect([diaNaFrase(dia, AGORA), diaNaBarra(dia, AGORA)]).toEqual([frase, barra]);
});

test.each([
  ["2027-01-14T19:12:00Z", "Hoje às 16h12", "desde 16h12"],
  ["2027-01-14T04:05:00Z", "Hoje à 1h05", "desde 1h05"],
  ["2027-01-14T00:05:00Z", "Ontem às 21h05", "desde ontem às 21h05"],
  ["2027-01-10T12:10:00Z", "Em 10 de janeiro às 9h10", "desde 10 de janeiro às 9h10"],
])("momento %s", (iso, quando, sinal) => {
  expect([comMaiuscula(momento(new Date(iso), AGORA)), desde(new Date(iso), AGORA)]).toEqual([quando, sinal]);
});
