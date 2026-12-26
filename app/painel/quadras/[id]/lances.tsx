"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { VideoClipe } from "@/app/a/[slug]/video-clipe";
import type { ClipePainel } from "@/app/lib/painel";
import { PedirConfirmacao } from "@/app/painel/confirmar";
import { focoPerdido } from "@/app/painel/foco";
import { IconeTocar } from "@/app/painel/icones";
import { outraAba } from "@/app/painel/outra-aba";
import { apagarClipeAction } from "./actions";
import type { TextosDoLance } from "./lance";

type Lance = Pick<ClipePainel, "id" | "status" | "url" | "capa"> & TextosDoLance;

// O endereço assinado muda a cada resposta do servidor. O que já está na tela fica com o seu:
// trocar faria o vídeo recomeçar e a capa piscar. Só troca o que falhou (ele vence em 15 min).
function useEndereco(url: string) {
  const [emUso, setEmUso] = useState(url);
  const [falhou, setFalhou] = useState(false);
  if (falhou && url !== emUso) {
    setEmUso(url);
    setFalhou(false);
  }
  return { emUso, falhou, setFalhou };
}

// Lance antigo pode não ter capa: a imagem sai e fica o fundo, sem ícone de imagem quebrada.
function Capa({ url }: { url: string }) {
  const { emUso, falhou, setFalhou } = useEndereco(url);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFalhou(true); // falhou antes de a página acordar
  }, [setFalhou]);
  // eslint-disable-next-line @next/next/no-img-element -- endereço assinado, sem cache do Next
  return falhou ? null : <img ref={img} src={emUso} alt="" loading="lazy" decoding="async" onError={() => setFalhou(true)} />;
}

function Video({ url, rotulo }: { url: string; rotulo: string }) {
  const { emUso, setFalhou } = useEndereco(url);
  return (
    <div className="pn-lance-video" onErrorCapture={() => setFalhou(true)}>
      <VideoClipe url={emUso} rotulo={rotulo} autoPlay />
    </div>
  );
}

export function LancesDaQuadra({ quadraId, lances, armazenamento }: { quadraId: string; lances: Lance[]; armazenamento: boolean }) {
  const router = useRouter();
  const [atualizando, atualizar] = useTransition();
  const [aberto, setAberto] = useState<string | null>(null); // um vídeo por vez
  const titulo = useRef<HTMLHeadingElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const tocado = useRef<string | null>(null);
  const apagado = useRef<{ id: string; lugar: number } | null>(null);

  const mostrar = (id: string, video: boolean) => {
    tocado.current = id;
    setAberto(video ? id : null);
  };
  // A capa e o vídeo trocam de lugar: o foco vai para o que entrou.
  useEffect(() => {
    if (tocado.current) lista.current?.querySelector<HTMLElement>(`#lance-${tocado.current} :is(video, a)`)?.focus();
  }, [aberto]);
  // O lance apagado levou o foco com ele: fica o que veio para o lugar.
  useEffect(() => {
    const foi = apagado.current;
    if (!foi || lances.some((l) => l.id === foi.id)) return;
    apagado.current = null;
    if (!focoPerdido()) return;
    const linha = lista.current?.children[Math.min(foi.lugar, lances.length - 1)];
    (linha?.querySelector<HTMLElement>("video, a, summary") ?? titulo.current)?.focus();
  }, [lances]);

  return (
    <section className="pn-secao" aria-labelledby="titulo-lances">
      <div className="pn-secao-cabeca">
        <h2 id="titulo-lances" ref={titulo} tabIndex={-1}>
          Lances gravados
        </h2>
        <a
          className="botao"
          href={`/painel/quadras/${quadraId}`}
          aria-live="polite"
          onClick={(e) => {
            if (outraAba(e)) return;
            e.preventDefault(); // recarregar a página voltaria ao alto dela
            atualizar(() => router.refresh());
          }}
        >
          {atualizando ? "Atualizando…" : "Atualizar lista"}
        </a>
      </div>
      {!armazenamento && (
        <p className="pn-dica" role="status">
          Vídeos indisponíveis no momento.
        </p>
      )}
      {lances.length === 0 ? (
        <p className="pn-dica">Nenhum lance. Eles aparecem aqui quando alguém aperta o botão da quadra.</p>
      ) : (
        <ol ref={lista} className="pn-lances">
          {lances.map((l, i) => {
            const nome = `o lance de ${l.quando.replace(/^Em /, "").toLowerCase()}`;
            const video = aberto === l.id && l.url;
            return (
              <li
                key={l.id}
                id={`lance-${l.id}`}
                className={video ? "pn-lance pn-lance-aberto" : "pn-lance"}
                onSubmit={() => {
                  apagado.current = { id: l.id, lugar: i };
                }}
              >
                {video ? (
                  <Video url={video} rotulo={`Vídeo: ${nome}`} />
                ) : l.url ? (
                  <a
                    className="pn-lance-capa"
                    href={l.url}
                    aria-label={`Ver ${nome}`}
                    onClick={(e) => {
                      if (outraAba(e)) return;
                      e.preventDefault();
                      mostrar(l.id, true);
                    }}
                  >
                    {l.capa && <Capa url={l.capa} />}
                    <IconeTocar />
                  </a>
                ) : (
                  <span className="pn-lance-capa" />
                )}
                <p className="pn-lance-texto">
                  <b>{l.quando}</b>
                  {(l.duracao || l.situacao) && (
                    <span>
                      {l.duracao && <small>{l.duracao}</small>} {l.situacao && <small className={l.status === "falhou" ? "pn-lance-falhou" : "pn-lance-situacao"}>{l.situacao}</small>}
                    </span>
                  )}
                  {l.motivo && <small>{l.motivo}</small>}
                </p>
                <div className="pn-lance-acoes">
                  {video && (
                    <button type="button" className="botao" aria-label={`Fechar ${nome}`} onClick={() => mostrar(l.id, false)}>
                      Fechar
                    </button>
                  )}
                  {l.apagar && (
                    <PedirConfirmacao
                      acao={apagarClipeAction}
                      campos={{ clipeId: l.id }}
                      rotulo="Apagar"
                      rotuloAcessivel={`Apagar ${nome}`}
                      pergunta={
                        <>
                          <b>Apagar o lance?</b> <small>O vídeo é apagado de vez. Não dá para desfazer.</small>
                        </>
                      }
                      confirmar="Apagar"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
