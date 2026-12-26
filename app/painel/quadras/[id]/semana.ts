import { DURACAO_MAX, DURACAO_MIN, minutosDeTexto, primeiroChoque, type Horario, type HorarioComId } from "@/app/lib/horarios";
import { centavosDeTexto, NOMES_DIAS, PRECO_MAX_CENTAVOS } from "@/app/lib/precos";
import { primeiroDe, type Valor } from "../../agenda/dias";
import { dasAs, plural } from "../../textos";
import { MSG_PRECO_INVALIDO } from "./horarios-apresentacao";

// Regras da semana de horários de uma quadra. Sem React e sem banco.

// Segunda primeiro, domingo por último: a semana de quadra começa na segunda.
export const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

// O dia da semana que veio da Agenda (`?semana=0` a `6`, domingo é 0) ou, sem ele, o de hoje.
export function lerSemana(v: Valor, hoje: number): number {
  const semana = primeiroDe(v);
  return semana !== undefined && /^[0-6]$/.test(semana) ? Number(semana) : hoje;
}

// Da hora cheia do primeiro horário da semana à do último, igual para os sete dias.
export function eixoDaSemana(hs: HorarioComId[]): { de: number; ate: number } | null {
  if (hs.length === 0) return null;
  const de = Math.floor(Math.min(...hs.map((h) => h.inicio)) / 60) * 60;
  return { de, ate: Math.ceil(Math.max(...hs.map((h) => h.fim)) / 60) * 60 };
}

// Um horário curto demais para o preço caber na régua: a semana inteira vira sequência.
export function semanaEmSequencia(hs: HorarioComId[]): boolean {
  const eixo = eixoDaSemana(hs);
  return eixo !== null && hs.some((h) => h.fim - h.inicio < 0.055 * (eixo.ate - eixo.de));
}

export function textoContagem(n: number): string {
  return n === 0 ? "Fechado" : plural(n, "horário", "horários");
}

// O mesmo "a partir de" que listarQuadras calcula no banco.
export function precoInicial(hs: HorarioComId[]): { aPartirDe: number | null; porHora: boolean } {
  if (hs.length === 0) return { aPartirDe: null, porHora: false };
  return { aPartirDe: Math.min(...hs.map((h) => h.precoCentavos)), porHora: hs.every((h) => h.fim - h.inicio === 60) };
}

export function nomeDoHorario(h: Horario): string {
  return `${NOMES_DIAS[h.diaSemana]}, ${dasAs(h)}`;
}

export function perguntaDeApagar(h: Horario): string {
  return `Apagar o horário ${dasAs(h)} de ${NOMES_DIAS[h.diaSemana].toLowerCase()}?`;
}

export type Rascunho = { inicio: string; fim: string; preco: string };
export type ErroDeCampo = { campo: keyof Rascunho; erro: string };

// As regras do servidor, ditas no campo que resolve. `ignorarId` é o próprio horário.
export function conferirHorario(h: Horario, doDia: HorarioComId[], ignorarId?: string): ErroDeCampo | null {
  const duracao = h.fim - h.inicio;
  if (duracao <= 0) return { campo: "fim", erro: "O fim precisa ser depois do início." };
  if (duracao < DURACAO_MIN || duracao > DURACAO_MAX) return { campo: "fim", erro: "Cada horário dura de 15 minutos a 12 horas." };
  const choque = primeiroChoque(h, doDia, ignorarId);
  if (choque) return { campo: "inicio", erro: `Bate com o horário ${dasAs(choque)}. Mude o início ou o fim.` };
  if (h.precoCentavos < 1 || h.precoCentavos > PRECO_MAX_CENTAVOS) return { campo: "preco", erro: "Preço fora do limite permitido." };
  return null;
}

// Os campos como estão escritos. O que está pela metade ("", "80,") não é erro ainda: só não
// dá para salvar.
export function conferirRascunho(
  v: Rascunho, diaSemana: number, doDia: HorarioComId[], ignorarId?: string,
): { pronto: boolean; erro: ErroDeCampo | null } {
  const inicio = minutosDeTexto(v.inicio), fim = minutosDeTexto(v.fim, true), preco = centavosDeTexto(v.preco);
  const precoPelaMetade = /^\s*$|,\s*$/.test(v.preco);
  const horas = inicio === null || fim === null ? null : conferirHorario({ diaSemana, inicio, fim, precoCentavos: preco ?? 1 }, doDia, ignorarId);
  const erro = horas ?? (preco === null && !precoPelaMetade ? { campo: "preco" as const, erro: MSG_PRECO_INVALIDO } : null);
  return { pronto: erro === null && inicio !== null && fim !== null && preco !== null, erro };
}
