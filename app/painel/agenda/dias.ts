import { diaDaSemana, diasDisponiveis, hojeLocal } from "@/app/lib/disponibilidade";
import { plural } from "../textos";

// Os dias e meses que a Agenda do dono alcança: a faixa de 10 dias, o calendário e
// as setas. Sem banco; `agora` vem sempre de quem chama.

export type Valor = string | string[] | undefined;

const MESES_PARA_TRAS = 3;
const DIAS_A_VISTA = 10;
const DIA_ISO = /^\d{4}-\d{2}-\d{2}$/;
export const NOME_CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export const primeiroDe = (v: Valor) => (Array.isArray(v) ? v[0] : v);

export function somaDias(dia: string, n: number): string {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

const ultimoDoMes = (mes: string) => somaDias(somaDias(`${mes}-01`, 32).slice(0, 7) + "-01", -1);

// Faixa do calendário do dono: do 1º dia de 3 meses atrás até o fim da janela de reserva.
export function faixaDoDono(agora: Date): { de: string; ate: string } {
  const [a, m] = hojeLocal(agora).split("-").map(Number);
  const de = new Date(Date.UTC(a, m - 1 - MESES_PARA_TRAS, 1)).toISOString().slice(0, 10);
  const janela = diasDisponiveis(agora);
  return { de, ate: janela[janela.length - 1].valor };
}

// Dia da URL dentro da faixa (e que existe no calendário); o resto vira hoje.
export function lerDiaDono(v: Valor, agora: Date): string {
  const d = primeiroDe(v);
  const { de, ate } = faixaDoDono(agora);
  if (typeof d === "string" && DIA_ISO.test(d) && somaDias(d, 0) === d && d >= de && d <= ate) return d;
  return hojeLocal(agora);
}

export function mesesDoDono(agora: Date): string[] {
  const { de, ate } = faixaDoDono(agora);
  const meses: string[] = [];
  for (let m = de.slice(0, 7); m <= ate.slice(0, 7); m = somaDias(`${m}-01`, 32).slice(0, 7)) meses.push(m);
  return meses;
}

export function lerMesDono(v: Valor, dia: string, agora: Date): string {
  const m = primeiroDe(v);
  return typeof m === "string" && mesesDoDono(agora).includes(m) ? m : dia.slice(0, 7);
}

export type DiaDoDono = { dia: string; numero: number; doMes: boolean; n: number; escolhido: boolean; hoje: boolean; naFaixa: boolean };

// Semanas de domingo a sábado cobrindo o mês, com a contagem de reservas de cada dia.
export function calendarioDoDono(mes: string, porDia: Map<string, number>, escolhido: string, agora: Date): DiaDoDono[][] {
  const hoje = hojeLocal(agora);
  const { de, ate } = faixaDoDono(agora);
  const primeiro = `${mes}-01`;
  const ultimo = ultimoDoMes(mes);
  const semanas: DiaDoDono[][] = [];
  for (let d = somaDias(primeiro, -diaDaSemana(primeiro)); d <= ultimo || diaDaSemana(d) !== 0; d = somaDias(d, 1)) {
    if (diaDaSemana(d) === 0) semanas.push([]);
    semanas[semanas.length - 1].push({
      dia: d,
      numero: Number(d.slice(8)),
      doMes: d.slice(0, 7) === mes,
      n: porDia.get(d) ?? 0,
      escolhido: d === escolhido,
      hoje: d === hoje,
      naFaixa: d >= de && d <= ate,
    });
  }
  return semanas;
}

// O mês da seta, ou null quando ela sai da faixa.
export function mesVizinho(mes: string, passo: -1 | 1, agora: Date): string | null {
  const meses = mesesDoDono(agora);
  return meses[meses.indexOf(mes) + passo] ?? null;
}

const dezDias = (agora: Date) => diasDisponiveis(agora).slice(0, DIAS_A_VISTA).map((d) => d.valor);

// Os meses a contar: o atual, sempre primeiro, o seguinte quando os 10 dias passam
// para ele, e o que está aberto no calendário.
export function mesesDasContagens(agora: Date, mesAberto: string | null): string[] {
  const meses = new Set(dezDias(agora).map((d) => d.slice(0, 7)));
  if (mesAberto) meses.add(mesAberto);
  return [...meses];
}

export function diasDaFaixa(
  agora: Date, porDia: Map<string, number>, escolhido: string,
): { dia: string; nome: string; numero: number; conta: string; escolhido: boolean }[] {
  return dezDias(agora).map((dia, i) => ({
    dia,
    nome: i === 0 ? "hoje" : i === 1 ? "amanhã" : NOME_CURTO[diaDaSemana(dia)],
    numero: Number(dia.slice(8)),
    conta: plural(porDia.get(dia) ?? 0, "reserva", "reservas"),
    escolhido: dia === escolhido,
  }));
}
