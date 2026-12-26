import { expect, test } from "vitest";
import { erroNoPreco, nomeLongo, previaDoLote, primeiroDaSugestao, sugestaoDeHorario } from "@/app/painel/quadras/[id]/semana";

const h = (inicio: number, fim: number, precoCentavos = 14000) => ({ id: `${inicio}`, diaSemana: 4, inicio, fim, precoCentavos });

test("sugestão: primeiro vão a partir das 8h, com duração e preço do primeiro horário do dia", () => {
  expect(sugestaoDeHorario([])).toEqual({ das: "08:00", ate: "13:00", duracao: 60, preco: "" });
  expect(sugestaoDeHorario([h(480, 540), h(540, 600), h(840, 900, 22000)])).toEqual({ das: "10:00", ate: "14:00", duracao: 60, preco: "140,00" });
  expect(sugestaoDeHorario([h(480, 570, 21000), h(630, 720)])).toEqual({ das: "12:00", ate: "17:00", duracao: 90, preco: "210,00" });
  expect(sugestaoDeHorario([h(420, 520)])).toEqual({ das: "08:40", ate: "13:40", duracao: 60, preco: "140,00" }); // 1h40 não está nas durações
  expect(sugestaoDeHorario([h(480, 1080), h(1080, 1440)])).toEqual({ das: "", ate: "", duracao: 60, preco: "140,00" });
});

test("prévia do lote risca o que bate e conta o que cria", () => {
  const previa = (das: string, ate: string, doDia = [h(960, 1020)]) => previaDoLote({ diaSemana: 4, das, ate, duracao: 60 }, doDia);
  expect(previa("14:00", "19:00")).toEqual({
    itens: [["14h às 15h", false], ["15h às 16h", false], ["16h às 17h", true], ["17h às 18h", false], ["18h às 19h", false]].map(([texto, bate]) => ({ texto, bate })),
    criar: 4, aviso: "1 horário bate com outro que já existe e não será criado.", botao: "Criar 4 horários",
  });
  expect(previa("16:00", "18:00", [h(960, 1080)])).toMatchObject({ criar: 0, aviso: "2 horários batem com outros que já existem e não serão criados.", botao: "Nenhum horário para criar" });
  expect(previa("23:00", "00:00")).toMatchObject({ criar: 1, aviso: null, botao: "Criar 1 horário" });
  expect(previa("", "19:00")).toEqual({ itens: [], criar: 0, aviso: null, botao: "Nenhum horário para criar" });
});

test("um horário só: o primeiro da sugestão", () => {
  expect(primeiroDaSugestao({ das: "10:00", ate: "14:00", duracao: 60, preco: "140,00" })).toEqual({ inicio: "10:00", fim: "11:00", preco: "140,00" });
  expect(primeiroDaSugestao({ das: "22:30", ate: "00:00", duracao: 90, preco: "" })).toEqual({ inicio: "22:30", fim: "00:00", preco: "" });
  expect(primeiroDaSugestao({ das: "", ate: "", duracao: 60, preco: "140,00" })).toEqual({ inicio: "", fim: "", preco: "140,00" });
});

test("preço pela metade não é erro; o que o servidor recusa, é", () => {
  for (const t of ["", " ", "80,", "80", "80,50", "R$ 1.234,56"]) expect(erroNoPreco(t)).toBeNull();
  for (const t of ["80.5", "abc", "0", "10000,01"]) expect(erroNoPreco(t)).toBe("Preço inválido. Use reais, por exemplo 80 ou 80,50.");
});

test("nome do dia por extenso", () => {
  expect([0, 1, 6].map(nomeLongo)).toEqual(["Domingo", "Segunda-feira", "Sábado"]);
});
