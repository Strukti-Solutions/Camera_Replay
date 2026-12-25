import { redirect } from "next/navigation";
import { exigirSessao } from "../sessao-atual";
import { caminhoDaAgenda } from "./caminho";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Endereço antigo da agenda.
export default async function PaginaReservasAntiga({ searchParams }: Props) {
  await exigirSessao();
  redirect(caminhoDaAgenda(await searchParams));
}
