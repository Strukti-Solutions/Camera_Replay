import {
  chocam, DURACAO_MAX, DURACAO_MIN, DURACOES_FIXOS, gerarFixos, minutosDeTexto, primeiroChoque, type Horario,
  type HorarioComId,
} from "@/app/lib/horarios";
import { centavosDeTexto, NOMES_DIAS, PRECO_MAX_CENTAVOS } from "@/app/lib/precos";
import { primeiroDe, type Valor } from "../../agenda/dias";
import { dasAs, intervaloAs, plural } from "../../textos";
import { MSG_PRECO_INVALIDO, precoParaCampo, valorHora } from "./horarios-apresentacao";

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

export function nomeLongo(dia: number): string {
  return dia === 0 || dia === 6 ? NOMES_DIAS[dia] : `${NOMES_DIAS[dia]}-feira`;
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

// "" e "80," são de quem ainda está escrevendo: não são erro.
export function erroNoPreco(texto: string): string | null {
  return centavosDeTexto(texto) !== null || /^\s*$|,\s*$/.test(texto) ? null : MSG_PRECO_INVALIDO;
}

// Os campos como estão escritos. O que está pela metade ("", "80,") não é erro ainda: só não
// dá para salvar.
export function conferirRascunho(
  v: Rascunho, diaSemana: number, doDia: HorarioComId[], ignorarId?: string,
): { pronto: boolean; erro: ErroDeCampo | null } {
  const inicio = minutosDeTexto(v.inicio), fim = minutosDeTexto(v.fim, true), preco = centavosDeTexto(v.preco);
  const noPreco = erroNoPreco(v.preco);
  const horas = inicio === null || fim === null ? null : conferirHorario({ diaSemana, inicio, fim, precoCentavos: preco ?? 1 }, doDia, ignorarId);
  const erro = horas ?? (noPreco === null ? null : { campo: "preco" as const, erro: noPreco });
  return { pronto: erro === null && inicio !== null && fim !== null && preco !== null, erro };
}

export type Lote = { das: string; ate: string; duracao: number; preco: string };

// O primeiro vão do dia, a partir das 8h, em que cabe um horário, com a duração e o preço do
// primeiro horário do dia. Num dia sem vão, as horas ficam em branco.
export function sugestaoDeHorario(doDia: HorarioComId[]): Lote {
  const primeiro = doDia.at(0);
  const daPrimeira = primeiro ? primeiro.fim - primeiro.inicio : 60;
  const duracao = DURACOES_FIXOS.includes(daPrimeira) ? daPrimeira : 60;
  const preco = primeiro ? precoParaCampo(primeiro.precoCentavos) : "";
  let livre = 480;
  for (const h of [...doDia, { inicio: 1440, fim: 1440 }]) {
    if (h.inicio - livre >= Math.max(60, duracao)) {
      return { das: valorHora(livre), ate: valorHora(Math.min(h.inicio, livre + 300)), duracao, preco };
    }
    livre = Math.max(livre, h.fim);
  }
  return { das: "", ate: "", duracao, preco };
}

export function primeiroDaSugestao({ das, duracao, preco }: Lote): Rascunho {
  const inicio = minutosDeTexto(das);
  return { inicio: das, fim: inicio === null ? "" : valorHora(inicio + duracao), preco };
}

// Os horários que o lote cria, com os que batem riscados: o servidor pula esses.
export function previaDoLote(
  e: { diaSemana: number; das: string; ate: string; duracao: number }, doDia: HorarioComId[],
): { itens: { texto: string; bate: boolean }[]; criar: number; aviso: string | null; botao: string } {
  const das = minutosDeTexto(e.das), ate = minutosDeTexto(e.ate, true);
  const lote = das === null || ate === null ? [] : gerarFixos({ diaSemana: e.diaSemana, das, ate, duracao: e.duracao, precoCentavos: 1 });
  const itens = lote.map((h) => ({ texto: intervaloAs(h), bate: doDia.some((x) => chocam(h, x)) }));
  const batem = itens.filter((i) => i.bate).length, criar = itens.length - batem;
  return {
    itens,
    criar,
    aviso:
      batem === 0 ? null
      : batem === 1 ? "1 horário bate com outro que já existe e não será criado."
      : `${batem} horários batem com outros que já existem e não serão criados.`,
    botao: criar === 0 ? "Nenhum horário para criar" : `Criar ${plural(criar, "horário", "horários")}`,
  };
}
