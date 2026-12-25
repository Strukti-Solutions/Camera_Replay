import { redirect } from "next/navigation";
import { afterEach, expect, test, vi } from "vitest";
import { comRede } from "../app/painel/com-rede";

type Estado = { erro: string | null; motivo: string };
const ZERO: Estado = { erro: null, motivo: "" };
const semRede = (dados: FormData): Estado => ({ erro: "sem rede", motivo: String(dados.get("motivo")) });
const escrito = () => {
  const dados = new FormData();
  dados.set("motivo", "Chuva");
  return dados;
};

afterEach(() => vi.unstubAllGlobals());

test("no servidor vai a própria ação: é ela que faz o formulário funcionar sem JavaScript", () => {
  const acao = async () => ZERO;
  expect(comRede(acao, semRede)).toBe(acao);
});

test("no navegador, a chamada que não chega ao servidor vira uma recusa com o que foi escrito", async () => {
  vi.stubGlobal("window", {});
  const cai = async (): Promise<Estado> => {
    throw new TypeError("Failed to fetch");
  };
  expect(await comRede(cai, semRede)(ZERO, escrito())).toEqual({ erro: "sem rede", motivo: "Chuva" });
});

test("a resposta e a volta da ação passam direto", async () => {
  vi.stubGlobal("window", {});
  const recusa = { erro: "A reserva já começou.", motivo: "Chuva" };
  expect(await comRede(async () => recusa, semRede)(ZERO, escrito())).toBe(recusa);
  const volta = async (): Promise<Estado> => redirect("/painel?ok=cancelada");
  await expect(comRede(volta, semRede)(ZERO, escrito())).rejects.toThrow("NEXT_REDIRECT");
});
