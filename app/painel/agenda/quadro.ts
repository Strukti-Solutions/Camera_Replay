import { diaDaSemana, hojeLocal, instanteDoMinuto, partesDoInstante } from "@/app/lib/disponibilidade";
import { textoMinutos, type HorarioComId } from "@/app/lib/horarios";
import type { ItemAgenda } from "@/app/lib/reservas";
import { dasAs, diaNaFrase, intervaloAs, plural, textoValor } from "../textos";

// Regras do quadro da Agenda: o que vira bloco, em que período aparece e em que
// horas. Sem React e sem banco; `agora` (ou o minuto dele) vem sempre de fora.

export type PeriodoAgenda = "agora" | "manha" | "tarde" | "noite";
export type PeriodoDoDia = Exclude<PeriodoAgenda, "agora">;
export type Tempo = "passado" | "andamento" | "futuro";
export type Janela = { de: number; ate: number }; // minutos desde 0h
export type QuadraAgenda = { id: string; nome: string; horarios: HorarioComId[] };

export type Bloco = {
  chave: string; // id da reserva ou do bloqueio; no livre e no vago, "<id da quadra>.<início>-<fim>"
  tipo: "reserva" | "bloqueio" | "livre" | "vago";
  quadraId: string;
  inicio: number;
  fim: number;
  tempo: Tempo;
  titulo: string; // nome do jogador, motivo, "21h" ou "Vago"
  centavos: number;
  online: boolean;
};

export type Cancelada = { id: string; jogador: string; onde: string; motivo: string };

export const NOME_PERIODO: Record<PeriodoAgenda, string> = { agora: "Agora", manha: "Manhã", tarde: "Tarde", noite: "Noite" };
export const QUANDO: Record<PeriodoAgenda, string> = {
  agora: "nas próximas horas", manha: "de manhã", tarde: "à tarde", noite: "à noite",
};

const JANELAS: Record<PeriodoDoDia, Janela> = {
  manha: { de: 0, ate: 720 }, tarde: { de: 720, ate: 1080 }, noite: { de: 1080, ate: 1440 },
};
const HORAS_DO_AGORA = 6;

// Campo 2 antes de Campo 10, sem ligar para maiúscula.
export function emOrdemDeNome<T extends { nome: string }>(quadras: T[]): T[] {
  return [...quadras].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { numeric: true, sensitivity: "base" }));
}

export function minutoDeAgora(dia: string, agora: Date): number | null {
  const p = partesDoInstante(agora);
  return p.dia === dia ? p.minuto : null;
}

export function periodoDoInicio(inicio: number): PeriodoDoDia {
  return inicio < JANELAS.tarde.de ? "manha" : inicio < JANELAS.noite.de ? "tarde" : "noite";
}

// Minutos de um item dentro do dia em que ele começa; quem vira o dia vai até as 24h.
export function minutosDoItem(i: ItemAgenda): { dia: string; inicio: number; fim: number } {
  const de = partesDoInstante(i.inicio), ate = partesDoInstante(i.fim);
  return { dia: de.dia, inicio: de.minuto, fim: ate.dia === de.dia ? ate.minuto : 1440 };
}

// Os blocos do dia, quadra por quadra na ordem recebida e por início em cada uma:
// reservas e bloqueios confirmados e, em volta deles, os horários criados. O que já
// começou sem ninguém é "vago". Dia que passou só mostra o que aconteceu.
export function blocosDoDia(itens: ItemAgenda[], quadras: QuadraAgenda[], dia: string, agora: Date): Bloco[] {
  const jaPassou = dia < hojeLocal(agora);
  const tempoDe = (inicio: number, fim: number): Tempo =>
    instanteDoMinuto(dia, fim) <= agora.getTime() ? "passado" : instanteDoMinuto(dia, inicio) <= agora.getTime() ? "andamento" : "futuro";

  return quadras.flatMap((q) => {
    const tomados = itens.flatMap((i): Bloco[] => {
      const m = minutosDoItem(i);
      if (i.quadraId !== q.id || i.situacao !== "confirmada" || m.dia !== dia) return [];
      return [{
        chave: i.id,
        tipo: i.tipo,
        quadraId: q.id,
        inicio: m.inicio,
        fim: m.fim,
        tempo: tempoDe(m.inicio, m.fim),
        titulo: i.tipo === "reserva" ? (i.jogador ?? "Conta apagada") : (i.motivo ?? ""),
        centavos: i.totalCentavos ?? 0,
        online: i.pagamento === "online",
      }];
    });
    const semana = diaDaSemana(dia);
    const abertos = jaPassou ? [] : q.horarios.flatMap((h): Bloco[] => {
      if (h.diaSemana !== semana || tomados.some((t) => h.inicio < t.fim && t.inicio < h.fim)) return [];
      const tempo = tempoDe(h.inicio, h.fim);
      const livre = tempo === "futuro";
      return [{
        chave: `${q.id}.${h.inicio}-${h.fim}`,
        tipo: livre ? "livre" : "vago",
        quadraId: q.id,
        inicio: h.inicio,
        fim: h.fim,
        tempo,
        titulo: livre ? textoMinutos(h.inicio) : "Vago",
        centavos: h.precoCentavos,
        online: false,
      }];
    });
    return [...tomados, ...abertos].sort((a, b) => a.inicio - b.inicio);
  });
}

// "Agora" vai da hora cheia até 6 horas depois, sem passar da meia-noite. Se algo em
// andamento começou antes dela, abre 30 minutos mais cedo.
export function janelaDoPeriodo(p: PeriodoAgenda, blocos: Bloco[], minuto: number | null): Janela {
  if (p !== "agora") return JANELAS[p];
  const hora = Math.floor((minuto ?? 0) / 60) * 60;
  const vemDeAntes = blocos.some((b) => b.tempo === "andamento" && b.inicio < hora);
  return { de: vemDeAntes ? Math.max(0, hora - 30) : hora, ate: Math.min(1440, hora + HORAS_DO_AGORA * 60) };
}

export function blocosDoPeriodo(p: PeriodoAgenda, blocos: Bloco[], minuto: number | null): Bloco[] {
  const j = janelaDoPeriodo(p, blocos, minuto);
  return blocos.filter((b) =>
    p === "agora" ? b.tempo === "andamento" || (b.inicio >= j.de && b.inicio < j.ate) : b.inicio < j.ate && b.fim > j.de,
  );
}

// Cada reserva conta só no período em que começa.
export function reservasPorPeriodo(blocos: Bloco[]): Record<PeriodoDoDia, number> {
  const n: Record<PeriodoDoDia, number> = { manha: 0, tarde: 0, noite: 0 };
  for (const b of blocos) if (b.tipo === "reserva") n[periodoDoInicio(b.inicio)]++;
  return n;
}

// Hoje abre em "Agora"; sem nada em andamento nem por vir nas próximas horas, no
// próximo período com horário ou, sem próximo, no último que teve. Outro dia abre em
// noite, tarde ou manhã, o primeiro com algum horário.
export function periodoQueAbre(blocos: Bloco[], minuto: number | null): PeriodoAgenda {
  const inicios = (lista: Bloco[]) => lista.map((b) => b.inicio);
  if (minuto !== null) {
    if (blocosDoPeriodo("agora", blocos, minuto).some((b) => b.tempo !== "passado")) return "agora";
    const porVir = inicios(blocos.filter((b) => b.tempo === "futuro"));
    if (porVir.length > 0) return periodoDoInicio(Math.min(...porVir));
  }
  return blocos.length > 0 ? periodoDoInicio(Math.max(...inicios(blocos))) : "noite";
}

// O período pedido na URL ou o que abre primeiro. Reserva escolhida que não aparece nele
// leva ao período em que ela começa.
export function periodoMostrado(
  p: { periodo: PeriodoAgenda | null; reserva: string | null }, blocos: Bloco[], minuto: number | null,
): PeriodoAgenda {
  if (p.periodo) return p.periodo;
  const abre = periodoQueAbre(blocos, minuto), b = blocos.find((x) => x.chave === p.reserva);
  return !b || blocosDoPeriodo(abre, blocos, minuto).includes(b) ? abre : periodoDoInicio(b.inicio);
}

// Horas do quadro: da hora cheia do primeiro item visível à do último, somando todas
// as quadras. Em "Agora", nunca antes do começo dele.
export function eixoDaAgenda(p: PeriodoAgenda, visiveis: Bloco[], janela: Janela): Janela {
  if (visiveis.length === 0) return janela;
  const de = Math.floor(Math.min(...visiveis.map((b) => b.inicio)) / 60) * 60;
  const ate = Math.ceil(Math.max(...visiveis.map((b) => b.fim)) / 60) * 60;
  return { de: p === "agora" ? Math.max(de, janela.de) : de, ate };
}

const PERTO_DO_AGORA = 24; // minutos: menos que isso, a hora escrita encosta na do agora

// As horas cheias da régua, sem a do fim e sem a que ficaria embaixo da linha do agora.
export function marcasDaRegua(eixo: Janela, minuto: number | null): number[] {
  const aLinha = minuto !== null && minuto >= eixo.de && minuto <= eixo.ate ? minuto : null;
  const marcas: number[] = [];
  for (let m = Math.ceil(eixo.de / 60) * 60; m < eixo.ate; m += 60) {
    if (aLinha === null || Math.abs(m - aLinha) > PERTO_DO_AGORA) marcas.push(m);
  }
  return marcas;
}

// A parte do bloco que cabe nas horas do quadro, e quanto dela já foi jogado (0 a 1).
export function trecho(b: Bloco, eixo: Janela, minuto: number | null): { de: number; ate: number; cortado: boolean; feito: number } {
  const de = Math.max(b.inicio, eixo.de), ate = Math.min(b.fim, eixo.ate);
  const feito = minuto === null || ate <= de ? 0 : Math.min(1, Math.max(0, (minuto - de) / (ate - de)));
  return { de, ate, cortado: b.inicio < eixo.de, feito };
}

const menorTrecho = (blocos: Bloco[], eixo: Janela) =>
  Math.min(...blocos.map((b) => { const t = trecho(b, eixo, null); return t.ate - t.de; }));

// Horário curto demais para a linha do computador (a mesma conta da home): a linha
// vira uma sequência de blocos, cada um com a própria hora.
export function linhaEmSequencia(daLinha: Bloco[], eixo: Janela): boolean {
  return daLinha.length > 0 && menorTrecho(daLinha, eixo) < 0.095 * (eixo.ate - eixo.de);
}

const HORA_MINIMA = 68; // px
const BLOCO_MINIMO = 49; // px: 44 de toque e 5 de intervalo

// No celular a hora cresce até o menor bloco visível ter tamanho de toque.
export function alturaDaHora(visiveis: Bloco[], eixo: Janela): number {
  if (visiveis.length === 0) return HORA_MINIMA;
  return Math.max(HORA_MINIMA, Math.ceil((BLOCO_MINIMO * 60) / menorTrecho(visiveis, eixo)));
}

// Uma frase sobre o que começa no período. "Livres" são só os que ainda não começaram.
export function resumoDoQuadro(p: PeriodoAgenda, visiveis: Bloco[], passou: boolean): string {
  const daqui = visiveis.filter((b) => (p === "agora" ? b.tempo !== "passado" : periodoDoInicio(b.inicio) === p));
  const r = daqui.filter((b) => b.tipo === "reserva").length;
  const livres = daqui.filter((b) => b.tipo === "livre").length;
  const quando = QUANDO[p];
  const reservas = r === 0 ? "Nenhuma reserva" : plural(r, "reserva", "reservas");
  if (passou) return `${reservas} ${quando}`;
  if (visiveis.length === 0) return `Sem horários ${quando}`;
  if (livres > 0) return `${reservas} e ${plural(livres, "horário livre", "horários livres")} ${quando}`;
  return r > 0 ? `${reservas}, nenhum horário livre ${quando}` : `Nenhuma reserva nem horário livre ${quando}`;
}

export function tituloDaAgenda(n: number, dia: string, agora: Date): string {
  return `${n === 0 ? "Nenhuma reserva" : plural(n, "reserva", "reservas")} ${diaNaFrase(dia, agora)}`;
}

function valorDoBloco(b: Bloco): string | null {
  const valor = textoValor(b.centavos);
  if (b.tipo === "livre") return valor;
  if (b.tipo !== "reserva") return null;
  return b.online ? `${valor} pago` : b.tempo === "passado" ? `${valor} na arena` : `Receber ${valor}`;
}

const NOME_DO_TIPO = { livre: "Livre", vago: "Vago" };

// O que o bloco escreve e o nome completo dele para leitor de tela.
export function textosDoBloco(b: Bloco, quadra: string): { horario: string; valor: string | null; nome: string } {
  const horario = intervaloAs(b), valor = valorDoBloco(b);
  const quem =
    b.tipo === "reserva" ? b.titulo
    : b.tipo === "bloqueio" ? (b.titulo ? `Bloqueado: ${b.titulo}` : "Bloqueado")
    : NOME_DO_TIPO[b.tipo];
  return { horario, valor, nome: [quem, quadra, horario, valor].filter(Boolean).join(", ") };
}

export function quemCancelou(i: ItemAgenda): string {
  return i.canceladaPor === "jogador" ? "Cancelada pelo jogador" : "Cancelada pela arena";
}

// As canceladas do dia inteiro, em ordem de horário. Bloqueio removido não aparece.
export function canceladasDoDia(itens: ItemAgenda[]): Cancelada[] {
  return itens
    .filter((i) => i.tipo === "reserva" && i.situacao === "cancelada")
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime())
    .map((i) => ({
      id: i.id,
      jogador: i.jogador ?? "Conta apagada",
      onde: `${i.quadra}, ${dasAs(minutosDoItem(i))}`,
      motivo: i.motivoCancelamento ? `${quemCancelou(i)}: ${i.motivoCancelamento}` : quemCancelou(i),
    }));
}
