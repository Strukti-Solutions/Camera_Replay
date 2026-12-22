import { diaPorExtenso } from "@/app/a/[slug]/apresentacao";
import { diaDaSemana, diasDisponiveis, diaValido, horariosDoDia } from "@/app/lib/disponibilidade";
import { grupoDoDia } from "@/app/lib/horarios";
import type { QuadraDoQuadro } from "@/app/lib/quadro-publico";
import { normalizar } from "@/app/lib/texto-busca";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";

export type { QuadraDoQuadro };

// Contas do quadro de horários da home. Sem banco nem cookie, para testar direto.

export const JANELA_DIAS = 10;

export const PERIODOS = ["manha", "tarde", "noite"] as const;
export type PeriodoDoDia = (typeof PERIODOS)[number];
export const TEXTO_PERIODO: Record<PeriodoDoDia, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
const PERIODO_DO_GRUPO = { "madrugada e manhã": "manha", tarde: "tarde", noite: "noite" } as const;
const periodoDe = (inicio: number): PeriodoDoDia => PERIODO_DO_GRUPO[grupoDoDia(inicio)];

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

type Valor = string | string[] | undefined;
const primeiro = (v: Valor) => (Array.isArray(v) ? v[0] : v);

export function lerPeriodo(v: Valor): PeriodoDoDia | null {
  return PERIODOS.find((p) => p === primeiro(v)) ?? null;
}

export const lerReplay = (v: Valor): boolean => primeiro(v) === "1";

const valoresDaJanela = (agora: Date) => diasDisponiveis(agora).slice(0, JANELA_DIAS).map((d) => d.valor);

export function janelaDoQuadro(agora: Date): { de: string; ate: string } {
  const dias = valoresDaJanela(agora);
  return { de: dias[0], ate: dias[dias.length - 1] };
}

export function lerDia(v: Valor, agora: Date): string | null {
  const dia = diaValido(primeiro(v), agora);
  return dia !== null && valoresDaJanela(agora).includes(dia) ? dia : null;
}

export type DiaDoQuadro = { valor: string; nome: string; numero: number; extenso: string; livres: number };

const horariosDe = (q: QuadraDoQuadro, dia: string, agora: Date) => horariosDoDia(q.horarios, dia, agora, q.ocupados);

export function diasDoQuadro(quadras: QuadraDoQuadro[], agora: Date): DiaDoQuadro[] {
  return valoresDaJanela(agora).map((valor, i) => ({
    valor,
    nome: i === 0 ? "hoje" : i === 1 ? "amanhã" : SEMANA[diaDaSemana(valor)],
    numero: Number(valor.slice(8)),
    extenso: diaPorExtenso(valor),
    livres: quadras.reduce((n, q) => n + horariosDe(q, valor, agora).filter((h) => h.livre).length, 0),
  }));
}

export function livresPorPeriodo(quadras: QuadraDoQuadro[], dia: string, agora: Date): Record<PeriodoDoDia, number> {
  const n = { manha: 0, tarde: 0, noite: 0 };
  for (const q of quadras) for (const h of horariosDe(q, dia, agora)) if (h.livre) n[periodoDe(h.horario.inicio)]++;
  return n;
}

// Sem escolha na URL: a noite, que é quando mais se joga; sem vaga à noite, a
// tarde; depois a manhã.
export function periodoPadrao(livres: Record<PeriodoDoDia, number>): PeriodoDoDia {
  return (["noite", "tarde", "manha"] as const).find((p) => livres[p] > 0) ?? "noite";
}

export type HorarioDaLinha = { inicio: number; fim: number; precoCentavos: number; livre: boolean };
export type LinhaDoQuadro = {
  id: string;
  nome: string;
  esporte: string;
  tipo: TipoDeQuadra;
  replay: boolean;
  arena: QuadraDoQuadro["arena"];
  horarios: HorarioDaLinha[];
};

// Uma linha por quadra com horário no dia e período: quem tem vaga primeiro,
// depois quem tem replay, depois a ordem do nome (que já vem do banco).
export function linhasDoQuadro(
  quadras: QuadraDoQuadro[], dia: string, periodo: PeriodoDoDia, agora: Date,
): LinhaDoQuadro[] {
  const temVaga = (l: LinhaDoQuadro) => l.horarios.some((h) => h.livre);
  return quadras
    .map((q) => ({
      id: q.id,
      nome: q.nome,
      esporte: q.esporte,
      tipo: tipoDeQuadra(q.esporte || q.nome),
      replay: q.replay,
      arena: q.arena,
      horarios: horariosDe(q, dia, agora)
        .filter((h) => periodoDe(h.horario.inicio) === periodo)
        .map(({ horario: h, livre }) => ({ inicio: h.inicio, fim: h.fim, precoCentavos: h.precoCentavos, livre })),
    }))
    .filter((l) => l.horarios.length > 0)
    .sort((a, b) => Number(temVaga(b)) - Number(temVaga(a)) || Number(b.replay) - Number(a.replay));
}

export type Eixo = { de: number; ate: number; horas: number[] };

// Horas cheias que cobrem todas as linhas: a régua do quadro no computador.
export function eixoDoQuadro(linhas: LinhaDoQuadro[]): Eixo | null {
  const todos = linhas.flatMap((l) => l.horarios);
  if (todos.length === 0) return null;
  const de = Math.floor(Math.min(...todos.map((h) => h.inicio)) / 60) * 60;
  const ate = Math.ceil(Math.max(...todos.map((h) => h.fim)) / 60) * 60;
  return { de, ate, horas: Array.from({ length: (ate - de) / 60 }, (_, i) => de + i * 60) };
}

// O esporte é texto livre do dono (ou vazio, e aí vale o nome da quadra): o
// desenho sai do que o texto diz.
export function tipoDeQuadra(esporte: string): TipoDeQuadra {
  const e = normalizar(esporte);
  if (e.includes("padel")) return "padel";
  if (e.includes("volei")) return "volei";
  if (/beach|areia|frescobol/.test(e)) return "beach";
  return "society";
}
