import { expect, test } from "vitest";
import {
  conferirHorario, conferirRascunho, eixoDaSemana, lerSemana, nomeDoHorario, perguntaDeApagar, precoInicial, semanaEmSequencia, textoContagem,
} from "@/app/painel/quadras/[id]/semana";

const h = (inicio: number, fim: number, precoCentavos = 14000) => ({ id: `${inicio}`, diaSemana: 4, inicio, fim, precoCentavos });

test("dia da semana da URL, contagem e horas da semana", () => {
  expect([lerSemana("0", 4), lerSemana("6", 4), lerSemana("7", 4), lerSemana("x", 4), lerSemana(undefined, 4), lerSemana(["2", "3"], 4)]).toEqual([0, 6, 4, 4, 4, 2]);
  expect([textoContagem(12), textoContagem(1), textoContagem(0)]).toEqual(["12 horários", "1 horário", "Fechado"]);
  expect([eixoDaSemana([h(450, 510), h(1290, 1350)]), eixoDaSemana([])]).toEqual([{ de: 420, ate: 1380 }, null]);
  expect([semanaEmSequencia([h(420, 480), h(1320, 1380)]), semanaEmSequencia([h(420, 465), h(1320, 1380)]), semanaEmSequencia([])]).toEqual([false, true, false]);
});

test("\"a partir de\" igual ao da lista: o menor preço, e por hora só quando todos duram 1 hora", () => {
  expect(precoInicial([h(420, 480), h(1080, 1140, 22000)])).toEqual({ aPartirDe: 14000, porHora: true });
  expect(precoInicial([h(420, 480), h(1080, 1170, 9000)])).toEqual({ aPartirDe: 9000, porHora: false });
  expect(precoInicial([])).toEqual({ aPartirDe: null, porHora: false });
});

test("o horário na barra e a pergunta antes de apagar", () => {
  expect([nomeDoHorario(h(1080, 1140)), perguntaDeApagar(h(1080, 1140))]).toEqual(["Quinta, das 18h às 19h", "Apagar o horário das 18h às 19h de quinta?"]);
  expect(perguntaDeApagar({ ...h(60, 1440), diaSemana: 0 })).toBe("Apagar o horário da 1h às 24h de domingo?");
});

test("erro no próprio campo", () => {
  const doDia = [h(1080, 1140)];
  expect(conferirHorario(h(1080, 1140), doDia, "1080")).toBeNull();
  expect(conferirHorario(h(1110, 1170), doDia)).toEqual({ campo: "inicio", erro: "Bate com o horário das 18h às 19h. Mude o início ou o fim." });
  expect(conferirHorario(h(1140, 1140), doDia)).toEqual({ campo: "fim", erro: "O fim precisa ser depois do início." });
  expect(conferirHorario(h(1140, 1150), doDia)).toEqual({ campo: "fim", erro: "Cada horário dura de 15 minutos a 12 horas." });
  expect(conferirHorario(h(1140, 1200, 0), doDia)).toEqual({ campo: "preco", erro: "Preço fora do limite permitido." });
});

test("campo pela metade não é erro ainda: só não dá para salvar", () => {
  const escrito = (inicio: string, fim: string, preco: string) => conferirRascunho({ inicio, fim, preco }, 4, [h(1080, 1140)]);
  for (const bom of [escrito("19:00", "20:00", "140,00"), escrito("23:00", "00:00", "140")]) expect(bom).toEqual({ pronto: true, erro: null });
  for (const falta of [escrito("", "20:00", "140"), escrito("19:00", "", "140"), escrito("19:00", "20:00", " "), escrito("19:00", "20:00", "80,")]) {
    expect(falta).toEqual({ pronto: false, erro: null });
  }
  // O choque aparece mesmo antes de o preço ser escrito.
  expect(escrito("18:30", "19:30", "")).toEqual({ pronto: false, erro: { campo: "inicio", erro: "Bate com o horário das 18h às 19h. Mude o início ou o fim." } });
  expect(escrito("19:00", "20:00", "80.5")).toEqual({ pronto: false, erro: { campo: "preco", erro: "Preço inválido. Use reais, por exemplo 80 ou 80,50." } });
});
