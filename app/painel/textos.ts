import { diaDaSemana, hojeLocal, partesDoInstante } from "@/app/lib/disponibilidade";
import { textoMinutos } from "@/app/lib/horarios";
import { textoDeCentavos } from "@/app/lib/precos";

// Formatos de valor, dia e hora do painel do dono. Sem banco e sem relógio próprio:
// `agora` vem sempre de quem chama.

export type Trecho = { inicio: number; fim: number }; // minutos desde 0h; 1440 = meia-noite do fim

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// Os centavos só aparecem quando existem.
export function textoValor(centavos: number): string {
  return textoDeCentavos(centavos).replace(/,00$/, "");
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}

// "a", "a e b", "a, b e c".
export function juntar(partes: string[]): string {
  return partes.length < 2 ? partes.join("") : `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;
}

export function comMaiuscula(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// "2027-01" ou "2027-01-14" → "janeiro".
export function mesEmTexto(mes: string): string {
  return MESES[Number(mes.slice(5, 7)) - 1];
}

// Só a 1h é singular: "à 1h", "às 18h".
const as = (minuto: number) => `${Math.floor(minuto / 60) === 1 ? "à" : "às"} ${textoMinutos(minuto)}`;

export function intervaloAs(h: Trecho): string {
  return `${textoMinutos(h.inicio)} ${as(h.fim)}`;
}

export function dasAs(h: Trecho): string {
  return `${Math.floor(h.inicio / 60) === 1 ? "da" : "das"} ${intervaloAs(h)}`;
}

const diasDeDistancia = (dia: string, agora: Date) => Math.round((Date.parse(dia) - Date.parse(hojeLocal(agora))) / 86_400_000);
const PERTO = new Map([[-1, "ontem"], [0, "hoje"], [1, "amanhã"]]);
const porExtenso = (dia: string) => `${Number(dia.slice(8))} de ${mesEmTexto(dia)}`;

// Dentro de uma frase: "hoje", "no sábado" (até 6 dias à frente), "em 21 de janeiro".
export function diaNaFrase(dia: string, agora: Date): string {
  const n = diasDeDistancia(dia, agora);
  const perto = PERTO.get(n);
  if (perto) return perto;
  if (n < 0 || n > 6) return `em ${porExtenso(dia)}`;
  const d = diaDaSemana(dia);
  return `${d === 0 || d === 6 ? "no" : "na"} ${DIAS[d]}`;
}

// Sozinho, com o dia da semana e a data: "sábado, 16 de janeiro".
export function diaNaBarra(dia: string, agora: Date): string {
  return PERTO.get(diasDeDistancia(dia, agora)) ?? `${DIAS[diaDaSemana(dia)]}, ${porExtenso(dia)}`;
}

const quandoFoi = (d: Date, agora: Date) => {
  const { dia, minuto } = partesDoInstante(d);
  return { minuto, perto: PERTO.get(diasDeDistancia(dia, agora)), data: porExtenso(dia) };
};

// "hoje às 16h12", "ontem às 21h05", "em 10 de janeiro às 9h10".
export function momento(d: Date, agora: Date): string {
  const q = quandoFoi(d, agora);
  return `${q.perto ?? `em ${q.data}`} ${as(q.minuto)}`;
}

// "desde 16h12", "desde ontem às 21h05", "desde 10 de janeiro às 9h10".
export function desde(d: Date, agora: Date): string {
  const q = quandoFoi(d, agora);
  return q.perto === "hoje" ? `desde ${textoMinutos(q.minuto)}` : `desde ${q.perto ?? q.data} ${as(q.minuto)}`;
}

export function aPartirDe(q: { aPartirDe: number | null; porHora: boolean }): string | null {
  return q.aPartirDe === null ? null : `a partir de ${textoValor(q.aPartirDe)}${q.porHora ? "/h" : ""}`;
}
