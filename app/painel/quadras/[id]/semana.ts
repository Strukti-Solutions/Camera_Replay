import { primeiroDe, type Valor } from "../../agenda/dias";

// O dia da semana que veio da Agenda (`?semana=0` a `6`, domingo é 0) ou, sem ele, o de hoje.
export function lerSemana(v: Valor, hoje: number): number {
  const semana = primeiroDe(v);
  return semana !== undefined && /^[0-6]$/.test(semana) ? Number(semana) : hoje;
}
