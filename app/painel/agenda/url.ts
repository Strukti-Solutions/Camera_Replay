import { hojeLocal } from "@/app/lib/disponibilidade";
import { plural } from "../textos";
import { lerDiaDono, lerMesDono, primeiroDe, type Valor } from "./dias";
import type { PeriodoAgenda } from "./quadro";

// O endereço da Agenda: tudo o que a tela mostra cabe nele, inclusive a escolha, para
// funcionar sem JavaScript. Valor inválido é ignorado, nunca dá erro.

export type Params = Record<string, Valor>;
export type Aviso = { ok: string } | { bloqueados: number; pulados: number };
export type PedidoAgenda = {
  dia: string;
  periodo: PeriodoAgenda | null;
  quadra: string | null;
  mes: string | null; // calendário aberto; null = 10 dias
  busca: string | null;
  pagina: number;
  reserva: string | null;
  cancelar: boolean;
  livres: string | null;
  aviso: Aviso | null;
};

const PERIODOS: PeriodoAgenda[] = ["agora", "manha", "tarde", "noite"];
const AVISOS_OK = ["cancelada", "bloqueado", "removido", "desbloqueado"];

const pagina = (v: string | undefined) => (v !== undefined && /^[1-9]\d{0,2}$/.test(v) ? Number(v) : 1);
const contagem = (v: string | undefined) => (v !== undefined && /^\d{1,2}$/.test(v) ? Number(v) : null);

function lerAviso(ok: string | undefined, b: string | undefined, p: string | undefined): Aviso | null {
  if (ok !== undefined && AVISOS_OK.includes(ok)) return { ok };
  const bloqueados = contagem(b), pulados = contagem(p);
  return bloqueados === null || pulados === null ? null : { bloqueados, pulados };
}

export function lerPedido(params: Params, quadras: { id: string }[], agora: Date): PedidoAgenda {
  const ler = (nome: string) => primeiroDe(params[nome]);
  const dia = lerDiaDono(params.dia, agora);
  const periodo = PERIODOS.find((p) => p === ler("periodo")) ?? null;
  const busca = ler("busca")?.trim() || null;
  const reserva = ler("reserva") || null;
  return {
    dia,
    periodo: periodo === "agora" && dia !== hojeLocal(agora) ? null : periodo,
    quadra: quadras.find((q) => q.id === ler("quadra"))?.id ?? null,
    mes: ler("ver") === "mes" ? lerMesDono(params.mes, dia, agora) : null,
    busca,
    pagina: busca === null ? 1 : pagina(ler("pagina")),
    reserva,
    cancelar: reserva !== null && ler("cancelar") === "1",
    livres: ler("livres") || null,
    aviso: lerAviso(ler("ok"), ler("bloqueados"), ler("pulados")),
  };
}

// Sempre na mesma ordem. Hoje sai sem `dia`: um endereço guardado de um dia para o
// outro abre no dia certo.
export function hrefAgenda(a: Partial<PedidoAgenda>, hoje: string): string {
  const q = new URLSearchParams();
  if (a.dia && a.dia !== hoje) q.set("dia", a.dia);
  if (a.periodo) q.set("periodo", a.periodo);
  if (a.quadra) q.set("quadra", a.quadra);
  if (a.mes) {
    q.set("ver", "mes");
    q.set("mes", a.mes);
  }
  if (a.busca) q.set("busca", a.busca);
  if (a.pagina && a.pagina > 1) q.set("pagina", String(a.pagina));
  if (a.reserva) q.set("reserva", a.reserva);
  if (a.cancelar) q.set("cancelar", "1");
  if (a.livres) q.set("livres", a.livres);
  for (const [k, v] of Object.entries(a.aviso ?? {})) q.set(k, String(v));
  const s = q.toString();
  return s ? `/painel?${s}` : "/painel";
}

export type LinksDaAgenda = ReturnType<typeof linksDaAgenda>;

// Os caminhos a partir da tela de agora. `volta` é ela sem a escolha e sem o aviso, para
// onde a ação leva. Trocar de dia só mantém a quadra e o calendário.
export function linksDaAgenda(p: PedidoAgenda, hoje: string) {
  const tela: PedidoAgenda = { ...p, reserva: null, cancelar: false, livres: null };
  const href = (a: Partial<PedidoAgenda>) => hrefAgenda(a, hoje);
  return {
    volta: href({ ...tela, aviso: null }),
    semBusca: href({ ...tela, busca: null, pagina: 1 }),
    dia: (dia: string) => href({ dia, quadra: p.quadra, mes: p.mes }),
    quadra: (quadra: string | null) => href({ ...tela, quadra, pagina: 1 }),
    periodo: (periodo: PeriodoAgenda) => href({ ...tela, periodo }),
    mes: (mes: string | null) => href({ ...tela, mes }),
    pagina: (n: number) => href({ ...tela, pagina: n }),
  };
}

const VOLTA = /^\/painel(\?[A-Za-z0-9=&%._*+-]*)?$/;

// Para onde a ação volta: só a própria Agenda, com os caracteres que hrefAgenda usa
// (nada de outro site nem de outro caminho).
export function voltaSegura(v: unknown): string {
  return typeof v === "string" && VOLTA.test(v) ? v : "/painel";
}

// A volta com o aviso da ação: sai o aviso anterior e a barra fecha.
export function comAviso(volta: string, aviso: Record<string, string>): string {
  const [caminho, busca = ""] = volta.split("?");
  const q = new URLSearchParams(busca);
  for (const k of ["ok", "bloqueados", "pulados", "reserva", "cancelar", "livres"]) q.delete(k);
  for (const [k, v] of Object.entries(aviso)) q.set(k, v);
  return `${caminho}?${q.toString()}`;
}

// O que saiu de um bloqueio: o aviso e, quando nenhum horário deu, o erro na barra.
export function textoDoBloqueio(bloqueados: number, pulados: number): string {
  const feito = bloqueados === 0 ? "Nenhum horário bloqueado." : `${plural(bloqueados, "horário bloqueado", "horários bloqueados")}.`;
  if (pulados > 0) return `${feito} ${plural(pulados, "pulado (já ocupado ou começado)", "pulados (já ocupados ou começados)")}.`;
  return bloqueados === 0 ? feito : `${feito} Ninguém consegue reservar.`;
}

// Textos fixos, montados só com números: nada do que vem na URL aparece na tela.
export function textoDoAviso(a: Aviso | null): string | null {
  if (a === null) return null;
  if (!("ok" in a)) return textoDoBloqueio(a.bloqueados, a.pulados);
  if (a.ok === "cancelada") return "Reserva cancelada. O horário voltou a ficar livre e o jogador vai receber um e-mail.";
  if (a.ok === "bloqueado") return textoDoBloqueio(1, 0);
  return "Horário desbloqueado. Os jogadores já podem reservar.";
}
