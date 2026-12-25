import { expect, test } from "vitest";
import { calendarioDoDono, faixaDoDono, lerDiaDono, lerMesDono, mesesDoDono } from "@/app/painel/agenda/dias";

const AGORA = new Date("2026-10-24T15:00:00Z"); // sábado, 12h em São Paulo; a janela vai até 23/11

test("faixaDoDono, mesesDoDono e lerDiaDono: de 3 meses para trás até o fim da janela", () => {
  expect(faixaDoDono(AGORA)).toEqual({ de: "2026-07-01", ate: "2026-11-23" });
  expect(mesesDoDono(AGORA)).toEqual(["2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
  expect(lerDiaDono(undefined, AGORA)).toBe("2026-10-24");
  expect(lerDiaDono("2026-07-01", AGORA)).toBe("2026-07-01");
  expect(lerDiaDono("2026-06-30", AGORA)).toBe("2026-10-24");
  expect(lerDiaDono("2026-11-23", AGORA)).toBe("2026-11-23");
  expect(lerDiaDono("2026-11-24", AGORA)).toBe("2026-10-24");
  expect(lerDiaDono(["2026-10-30", "x"], AGORA)).toBe("2026-10-30");
  expect(lerDiaDono("2026-02-31", AGORA)).toBe("2026-10-24");
  expect(lerDiaDono("lixo", AGORA)).toBe("2026-10-24");
});

test("lerMesDono: só mês da faixa; senão, o do dia aberto", () => {
  expect(lerMesDono(undefined, "2026-11-03", AGORA)).toBe("2026-11");
  expect(lerMesDono("2026-08", "2026-11-03", AGORA)).toBe("2026-08");
  expect(lerMesDono("2026-12", "2026-11-03", AGORA)).toBe("2026-11");
  expect(lerMesDono("lixo", "2026-10-24", AGORA)).toBe("2026-10");
});

test("calendarioDoDono: contagem, escolhido, hoje e dias fora da faixa", () => {
  const porDia = new Map([["2026-10-26", 4], ["2026-10-24", 2]]);
  const sem = calendarioDoDono("2026-10", porDia, "2026-10-26", AGORA);
  expect(sem[0].map((d) => d.dia)).toEqual(["2026-09-27", "2026-09-28", "2026-09-29", "2026-09-30", "2026-10-01", "2026-10-02", "2026-10-03"]);
  const achar = (dia: string) => sem.flat().find((d) => d.dia === dia)!;
  expect(achar("2026-10-26")).toMatchObject({ numero: 26, doMes: true, n: 4, escolhido: true, hoje: false, naFaixa: true });
  expect(achar("2026-10-24")).toMatchObject({ n: 2, hoje: true, escolhido: false });
  expect(achar("2026-09-30")).toMatchObject({ doMes: false });
  const nov = calendarioDoDono("2026-11", new Map(), "2026-10-24", AGORA).flat();
  expect(nov.find((d) => d.dia === "2026-11-23")!.naFaixa).toBe(true);
  expect(nov.find((d) => d.dia === "2026-11-24")!.naFaixa).toBe(false);
});
