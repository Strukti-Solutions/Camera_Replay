import { formatarDuracao, textoStatus } from "@/app/lib/formato";
import type { ClipePainel } from "@/app/lib/painel";
import { comMaiuscula, momento } from "@/app/painel/textos";

export type TextosDoLance = {
  quando: string;
  duracao: string; // vazia enquanto não se sabe
  situacao: string | null; // null quando está pronto
  motivo: string | null;
  apagar: boolean;
};

// O que a lista do dono diz de cada lance. O servidor monta: a hora é sempre a de Brasília.
export function textosDoLance(c: Pick<ClipePainel, "recebidoEm" | "status" | "motivo" | "duracao">, agora: Date): TextosDoLance {
  return {
    quando: comMaiuscula(momento(c.recebidoEm, agora)),
    duracao: c.duracao === null ? "" : formatarDuracao(c.duracao),
    situacao: c.status === "pronto" ? null : textoStatus(c.status),
    motivo: c.status === "falhou" && c.motivo ? `Motivo: ${c.motivo}` : null,
    apagar: c.status !== "pendente" && c.status !== "processando",
  };
}
