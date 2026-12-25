"use server";

import { after } from "next/server";
import { redirect, type RedirectType } from "next/navigation";
import { asaasDoAmbiente } from "@/app/lib/asaas";
import { avisarCancelamento, urlDoApp } from "@/app/lib/avisos-email";
import { criarEnvioEmail } from "@/app/lib/email";
import { estornarAposCancelar } from "@/app/lib/pagamentos";
import { poolCompartilhado } from "@/app/lib/pool";
import { MOTIVO_BLOQUEIO_MAX, MOTIVO_CANCELAMENTO_MAX, bloquearHorarios, cancelarPeloDono, removerBloqueio } from "@/app/lib/reservas";
import { exigirSessao } from "@/app/painel/sessao-atual";
import { MSG_BLOQUEIO_NAO_REMOVIDO, MSG_DONO_NAO_CANCELOU, MSG_FALTA_MOTIVO, MSG_MOTIVO_LONGO, MSG_TENTE_DE_NOVO } from "./mensagens";
import { comAviso, textoDoBloqueio, voltaSegura } from "./url";

// Server Actions são endpoints públicos: cada uma confere a sessão e usa só o
// arenaId dela e o relógio do servidor. Id de outra arena = inexistente (a lib
// filtra pelo arenaId). Depois de agir, voltam para a mesma tela da Agenda (campo
// "volta", só caminhos dela), com um aviso e a barra fechada.

const campo = (form: FormData, nome: string) => {
  const v = form.get(nome);
  return typeof v === "string" ? v : "";
};

export type EstadoAgenda = { erro: string | null; campo: "motivo" | null; motivo: string };

// No erro, o que foi escrito volta para o campo: sem JavaScript, ele se perderia.
const recusar = (erro: string, motivo = "", noCampo: EstadoAgenda["campo"] = null): EstadoAgenda => ({ erro, campo: noCampo, motivo });

// Troca o endereço em vez de empilhar: "voltar" no navegador não passa pela escolha antiga.
function voltarComAviso(form: FormData, aviso: Record<string, string>): never {
  redirect(comAviso(voltaSegura(campo(form, "volta")), aviso), "replace" as RedirectType);
}

export async function cancelarReservaDonoAction(_e: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const { arenaId } = await exigirSessao();
  const reservaId = campo(form, "reservaId"), motivo = campo(form, "motivo").trim();
  if (motivo.length > MOTIVO_CANCELAMENTO_MAX) return recusar(MSG_MOTIVO_LONGO, motivo, "motivo");
  let ok = false;
  try {
    ok = await cancelarPeloDono(poolCompartilhado(), arenaId, reservaId, motivo, new Date());
  } catch {
    return recusar(MSG_TENTE_DE_NOVO, motivo);
  }
  if (!ok) return recusar(MSG_DONO_NAO_CANCELOU, motivo);
  // Reserva paga online: estorno integral antes de responder (falha vira "pendente").
  await estornarAposCancelar(poolCompartilhado(), asaasDoAmbiente(), reservaId)
    .catch((e) => console.error("pagamento: estorno após cancelar:", e instanceof Error ? e.message : "erro"));
  // Aviso ao jogador, depois da resposta (não espera o Gmail).
  after(() => avisarCancelamento(poolCompartilhado(), reservaId, "dono", criarEnvioEmail(), urlDoApp()));
  voltarComAviso(form, { ok: "cancelada" });
}

export async function removerBloqueioAction(_e: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const { arenaId } = await exigirSessao();
  let ok = false;
  try {
    ok = await removerBloqueio(poolCompartilhado(), arenaId, campo(form, "reservaId"), new Date());
  } catch {
    return recusar(MSG_TENTE_DE_NOVO);
  }
  if (!ok) return recusar(MSG_BLOQUEIO_NAO_REMOVIDO);
  voltarComAviso(form, { ok: "desbloqueado" });
}

// "inicio-fim" em minutos; o que não for isso vira NaN e a lib pula.
const horarioDoCampo = (v: FormDataEntryValue) => {
  const m = typeof v === "string" ? /^(\d{1,4})-(\d{1,4})$/.exec(v) : null;
  return m ? { inicio: Number(m[1]), fim: Number(m[2]) } : { inicio: Number.NaN, fim: Number.NaN };
};

// Bloqueia os horários livres escolhidos na quadra (campo "h" repetido).
export async function bloquearAction(_e: EstadoAgenda, form: FormData): Promise<EstadoAgenda> {
  const { arenaId } = await exigirSessao();
  const motivo = campo(form, "motivo").trim();
  if (motivo === "") return recusar(MSG_FALTA_MOTIVO, "", "motivo");
  let r: Awaited<ReturnType<typeof bloquearHorarios>>;
  try {
    r = await bloquearHorarios(
      poolCompartilhado(),
      arenaId,
      { quadraId: campo(form, "quadraId"), dia: campo(form, "dia"), horarios: form.getAll("h").map(horarioDoCampo), motivo },
      new Date(),
    );
  } catch {
    return recusar(MSG_TENTE_DE_NOVO, motivo);
  }
  if (!r.ok) return recusar(r.erro, motivo, motivo.length > MOTIVO_BLOQUEIO_MAX ? "motivo" : null);
  // Todos tomados no meio tempo: nada mudou, então não há o que avisar como feito.
  if (r.bloqueados === 0) return recusar(textoDoBloqueio(0, r.pulados), motivo);
  voltarComAviso(form, { bloqueados: String(r.bloqueados), pulados: String(r.pulados) });
}
