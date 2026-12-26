"use server";

import { revalidatePath } from "next/cache";
import { atualizarArenaDono } from "@/app/lib/arena-dono";
import { criarGeocodificador } from "@/app/lib/geocodificar";
import { poolCompartilhado } from "@/app/lib/pool";
import { exigirSessao } from "../sessao-atual";
import { camposDoForm, type CamposArena } from "./campos";

// `escrito` volta quando o servidor recusa: é o que os campos mostram no lugar do que está salvo.
export type EstadoArena = { erro: string | null; ok: string | null; escrito: CamposArena | null };

// A arena vem sempre da sessão, nunca do formulário.
export async function salvarArenaAction(_e: EstadoArena, form: FormData): Promise<EstadoArena> {
  const { arenaId } = await exigirSessao();
  const escrito = camposDoForm(form);
  const { nome, ...endereco } = escrito;
  const r = await atualizarArenaDono(poolCompartilhado(), arenaId, { nome, endereco }, criarGeocodificador());
  if (!r.ok) return { erro: r.erro, ok: null, escrito };
  // Sem isto os campos e o nome no topo voltam aos valores antigos, e salvar de novo grava os antigos.
  revalidatePath("/painel", "layout");
  return {
    erro: null,
    escrito: null,
    ok: r.localizada
      ? "Arena salva."
      : r.motivo === "limite"
        ? "Endereço salvo. Para localizá-lo no mapa, salve de novo daqui a 1 minuto."
        : "Endereço salvo, mas não foi possível localizá-lo no mapa. Confira o endereço.",
  };
}
