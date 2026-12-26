import { describe, expect, test } from "vitest";
import { avisoReservas, precoParaCampo, resumoLote, rotuloDuracao, valorHora } from "@/app/painel/quadras/[id]/horarios-apresentacao";

describe("avisoReservas", () => {
  test("0 reservas, sem aviso", () => {
    expect(avisoReservas(0)).toBeNull();
  });
  test("1 reserva, singular", () => {
    expect(avisoReservas(1)).toBe("Esse horário tem 1 reserva futura; ela continua valendo como foi feita.");
  });
  test("3 reservas, plural", () => {
    expect(avisoReservas(3)).toBe("Esse horário tem 3 reservas futuras; elas continuam valendo como foram feitas.");
  });
});

describe("resumoLote", () => {
  test("vários criados", () => {
    expect(resumoLote(12, 0)).toBe("12 horários criados.");
  });
  test("um criado", () => {
    expect(resumoLote(1, 0)).toBe("1 horário criado.");
  });
  test("com pulados", () => {
    expect(resumoLote(12, 3)).toBe("12 horários criados; 3 batiam com outros que já existem.");
    expect(resumoLote(1, 1)).toBe("1 horário criado; 1 batia com outro que já existe.");
  });
  test("nenhum criado", () => {
    expect(resumoLote(0, 5)).toBe("Nenhum horário criado: todos batiam com outros que já existem.");
  });
});

describe("campos", () => {
  test("valorHora", () => {
    expect(valorHora(420)).toBe("07:00");
    expect(valorHora(945)).toBe("15:45");
    expect(valorHora(1440)).toBe("00:00");
  });
  test("precoParaCampo", () => {
    expect(precoParaCampo(8000)).toBe("80,00");
    expect(precoParaCampo(8050)).toBe("80,50");
  });
  test("rotuloDuracao", () => {
    expect([30, 45, 60, 90, 120].map(rotuloDuracao)).toEqual(["30 min", "45 min", "1 hora", "1h30", "2 horas"]);
  });
});
