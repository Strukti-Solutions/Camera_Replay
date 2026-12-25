"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { vigiarAba } from "./vigia";

// Sem rede, o refresh do Next vira uma navegação comum e abre a página de erro do
// navegador. O aparelho que acaba de acordar leva uns segundos para ter rede: antes de
// atualizar, a tela pergunta por um arquivo pequeno do site.
const temRede = () => fetch("/icon.svg", { method: "HEAD", cache: "no-store" }).then((r) => r.ok, () => false);

// O celular guarda a aba aberta de um dia para o outro. Quem volta depois de 1 minuto ou
// mais fora recebe a Agenda de agora. Quem troca o endereço por conta própria (AgendaViva)
// avisa a vigia que sai daqui, para a atualização a caminho não se perder.
export function useVoltaParaAba() {
  const router = useRouter();
  const vigia = useRef<ReturnType<typeof vigiarAba> | null>(null);
  useEffect(() => {
    const aba = vigiarAba({ escondida: document.hidden, temRede, atualizar: () => router.refresh() });
    vigia.current = aba;
    const mudou = () => (document.hidden ? aba.saiu() : aba.voltou());
    // Página que o navegador guardou inteira e trouxe de volta com o botão voltar.
    const guardada = (e: PageTransitionEvent) => {
      if (e.persisted) mudou();
    };
    document.addEventListener("visibilitychange", mudou);
    window.addEventListener("pageshow", guardada);
    return () => {
      aba.fechar();
      document.removeEventListener("visibilitychange", mudou);
      window.removeEventListener("pageshow", guardada);
    };
  }, [router]);
  return vigia;
}

export function RecarregaAoVoltar() {
  useVoltaParaAba();
  return null;
}
