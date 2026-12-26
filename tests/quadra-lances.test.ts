import { expect, test } from "vitest";
import type { ClipePainel } from "@/app/lib/painel";
import { textosDoLance } from "@/app/painel/quadras/[id]/lance";

const AGORA = new Date("2027-01-14T22:20:00Z");
const lance = (status: ClipePainel["status"], motivo: string | null = null) =>
  textosDoLance({ recebidoEm: new Date("2027-01-14T22:12:00Z"), status, motivo, duracao: 30 }, AGORA);

test("situação só quando não é pronto; na fila e processando não apagam", () => {
  expect(lance("pronto")).toEqual({ quando: "Hoje às 19h12", duracao: "30 s", situacao: null, motivo: null, apagar: true });
  expect(lance("falhou", "câmera offline")).toMatchObject({ situacao: "Falhou", motivo: "Motivo: câmera offline", apagar: true });
  expect(lance("parcial", "ignorado")).toMatchObject({ situacao: "Parcial", motivo: null, apagar: true });
  expect([lance("pendente"), lance("processando")]).toMatchObject([{ situacao: "Na fila", apagar: false }, { situacao: "Processando", apagar: false }]);
});

test("lance sem duração conhecida não mostra um traço no lugar dela", () => {
  const texto = (duracao: number | null) => textosDoLance({ recebidoEm: AGORA, status: "pendente", motivo: null, duracao }, AGORA).duracao;
  expect([texto(null), texto(65)]).toEqual(["", "1 min 05 s"]);
});
