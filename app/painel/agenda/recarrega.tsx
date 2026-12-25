"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { deveRecarregar } from "./busca";

// Sem rede, o refresh do Next vira uma navegação comum e abre a página de erro do
// navegador. O aparelho que acaba de acordar leva uns segundos para ter rede: antes de
// atualizar, a tela pergunta por um arquivo pequeno do site.
const temRede = () => fetch("/icon.svg", { method: "HEAD", cache: "no-store" }).then((r) => r.ok, () => false);

// O celular guarda a aba aberta de um dia para o outro. Quem volta depois de 1 minuto ou
// mais fora recebe a Agenda de agora; o que está escolhido ou escrito fica (AgendaViva).
export function RecarregaAoVoltar() {
  const router = useRouter();
  useEffect(() => {
    let aberta = true;
    let saiuEm: number | null = null;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const voltou = async () => {
      clearTimeout(espera);
      const desde = saiuEm;
      if (document.hidden || desde === null) return;
      saiuEm = null;
      if (!deveRecarregar(desde, Date.now())) return;
      const rede = await temRede();
      if (!aberta) return;
      if (rede) return router.refresh();
      saiuEm ??= desde;
      espera = setTimeout(voltou, 5_000);
    };
    const mudou = () => {
      if (document.hidden) saiuEm ??= Date.now();
      else voltou();
    };
    // Página que o navegador guardou inteira e trouxe de volta com o botão voltar.
    const guardada = (e: PageTransitionEvent) => {
      if (e.persisted) voltou();
    };
    document.addEventListener("visibilitychange", mudou);
    window.addEventListener("pageshow", guardada);
    return () => {
      aberta = false;
      clearTimeout(espera);
      document.removeEventListener("visibilitychange", mudou);
      window.removeEventListener("pageshow", guardada);
    };
  }, [router]);
  return null;
}
