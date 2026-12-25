"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { BarraDaEscolha, type Passo } from "./barra";
import { aoReceber, chavesDe, comEscolha, dadosDaBarra, livresDoDia, NADA, tocar, type Escolha } from "./escolha";
import { blocosDoPeriodo, type Bloco } from "./quadro";
import { QuadroDoDia, type QuadroProps } from "./quadro-do-dia";
import { useVoltaParaAba } from "./recarrega";

export type DadosAgenda = Omit<QuadroProps, "escolhidos" | "hrefDo" | "aoTocar"> & {
  dia: string;
  volta: string; // o endereço da tela sem a escolha e sem o aviso: para onde a ação leva
  quando: string; // o dia escrito na barra
  inicial: Escolha; // a escolha que veio no endereço
  aviso: string | null;
};

// Uma ação foi enviada e a resposta ainda não chegou à tela. Fica fora do componente porque
// a volta da ação o remonta (RedirectBoundary do Next), e é nessa hora que o aviso ganha o foco.
let emCurso = false;

const donoDoMotivo = (e: Escolha) => (e.tipo === "item" ? e.chave : e.tipo === "livres" ? e.quadraId : null);
const outraAba = (e: MouseEvent) => e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;

// A barra nunca tampa o bloco escolhido: se tampar, a página rola só a diferença.
function destampar(bloco: Element, barra: Element) {
  const falta = bloco.getBoundingClientRect().bottom + 8 - barra.getBoundingClientRect().top;
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (falta > 0) window.scrollBy({ top: falta, behavior: parado ? "instant" : "smooth" });
}

// O quadro com a escolha na hora, sem ir ao servidor: ela mora aqui e no endereço, trocado
// sem encher o histórico. Tudo o que se toca é um link para a mesma tela com outra escolha,
// e é por ele que a Agenda funciona sem JavaScript.
export function AgendaViva({ dados, cabeca, children }: { dados: DadosAgenda; cabeca: ReactNode; children?: ReactNode }) {
  const { volta, blocos, quadras } = dados;
  const vigia = useVoltaParaAba();
  const [tela, setTela] = useState({ dados, escolha: dados.inicial, aviso: dados.aviso });
  const [rascunho, setRascunho] = useState<{ dono: string; motivo: string } | null>(null);
  let { escolha, aviso } = tela;
  if (tela.dados !== dados) {
    escolha = aoReceber({ ...tela.dados, escolha }, dados, blocos);
    aviso = dados.aviso;
    setTela({ dados, escolha, aviso });
  }

  const barra = dadosDaBarra(escolha, blocos, quadras, dados.quando);
  const escolhidos = chavesDe(escolha);
  // "Escolher os 6 livres do dia" pega também os dos outros períodos, que não estão na tela.
  const naTela = blocosDoPeriodo(dados.periodo, blocos, dados.minuto).find((b) => escolhidos.includes(b.chave));
  const ancora = naTela ? `b-${naTela.chave}` : "dia-titulo";
  const dono = donoDoMotivo(escolha);
  const tocado = useRef<string | null>(null); // o último bloco tocado: é dele o foco quando a barra fecha
  const focar = useRef<string | null>(null); // o que recebe o foco quando a nova escolha aparecer
  const mostrar = useRef<"ao abrir" | "ao tocar" | null>("ao abrir"); // deixar o bloco escolhido à vista
  const aVista = useRef<HTMLElement | null>(null); // o bloco que a barra não pode tampar
  const refBarra = useRef<HTMLElement>(null);
  const refAviso = useRef<HTMLParagraphElement>(null);

  function mudar(nova: Escolha, foco: string | null) {
    if (emCurso) return;
    const novoDono = donoDoMotivo(nova);
    if (rascunho && novoDono !== null && novoDono !== rascunho.dono) setRascunho(null);
    focar.current = foco;
    mostrar.current = "ao tocar";
    setTela({ dados, escolha: nova, aviso });
    window.history.replaceState(null, "", comEscolha(dados, nova));
    vigia.current?.trocouEndereco();
  }

  // Ação recusada: sai o aviso da anterior, que diria o contrário do erro na barra.
  const aoAgir = useCallback((sim: boolean) => {
    emCurso = sim;
    if (!sim) setTela((t) => ({ ...t, aviso: null }));
  }, []);

  // Os links recarregam a página quando não há JavaScript: a âncora a leva de volta ao bloco,
  // e o aviso da ação anterior não vai junto.
  const passo = (nova: Escolha, foco: () => string | null): Passo => ({
    href: `${comEscolha(dados, nova)}#${ancora}`,
    onClick: (e) => {
      if (outraAba(e)) return;
      e.preventDefault();
      mudar(nova, foco());
    },
  });
  const cancelando = (sim: boolean): Escolha => (escolha.tipo === "item" ? { ...escolha, cancelando: sim } : escolha);
  const focoNoBloco = () => (tocado.current ? `b-${tocado.current}` : ancora);

  function aoTocar(e: MouseEvent<HTMLAnchorElement>, b: Bloco) {
    if (outraAba(e)) return;
    e.preventDefault();
    if (!emCurso) tocado.current = b.chave;
    const nova = tocar(escolha, b, blocos);
    // Pelo teclado, uma reserva leva direto à barra, que fica depois do quadro inteiro. Um
    // horário livre não: dá para escolher outros.
    mudar(nova, e.detail === 0 && nova.tipo === "item" ? "barra-texto" : null);
  }

  useEffect(() => {
    if (focar.current) document.getElementById(focar.current)?.focus();
    focar.current = null;
    aVista.current = document.getElementById(tocado.current && escolhidos.includes(tocado.current) ? `b-${tocado.current}` : ancora);
    if (mostrar.current && aVista.current && refBarra.current) {
      // Quem chega por um endereço pode ter o bloco fora da tela, até para o lado.
      if (mostrar.current === "ao abrir") aVista.current.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      destampar(aVista.current, refBarra.current);
    }
    mostrar.current = null;
  });

  // A página sabe a altura da barra, para o foco e a âncora pararem acima dela (painel.css).
  // Ela também cresce sem a escolha mudar: uma mensagem de erro, a tela que gira.
  const aberta = barra !== null;
  useLayoutEffect(() => {
    const el = refBarra.current, pagina = el?.closest("main");
    if (!aberta || !el || !pagina) return;
    let altura = 0;
    const medir = () => {
      altura = el.offsetHeight;
      pagina.style.setProperty("--barra-altura", `${altura}px`);
    };
    medir();
    const olho = new ResizeObserver(() => {
      if (el.offsetHeight > altura && aVista.current) destampar(aVista.current, el);
      medir();
    });
    olho.observe(el);
    return () => {
      olho.disconnect();
      pagina.style.removeProperty("--barra-altura");
    };
  }, [aberta]);

  // Chegaram dados: se vieram de uma ação feita aqui, o aviso dela ganha o foco.
  useEffect(() => {
    if (emCurso && dados.aviso !== null) refAviso.current?.focus();
    emCurso = false;
    vigia.current?.chegou();
  }, [dados, vigia]);

  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => {
      // Num campo de fora da barra (a busca), Esc é dele.
      const deFora = e.target instanceof HTMLInputElement && !refBarra.current?.contains(e.target);
      if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing && !deFora) mudar(NADA, focoNoBloco());
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  });

  return (
    <>
      <section className="pn-quadro-area" aria-labelledby="dia-titulo">
        {cabeca}
        {aviso && (
          <p ref={refAviso} className="pn-feito" role="status" tabIndex={-1}>
            {aviso}
          </p>
        )}
        <QuadroDoDia
          {...dados}
          escolhidos={new Set(escolhidos)}
          hrefDo={(b) => `${comEscolha(dados, tocar(escolha, b, blocos))}#b-${b.chave}`}
          aoTocar={aoTocar}
        />
        <p className="so-leitor" role="status">
          {barra && `${barra.nome}, ${barra.onde}`}
        </p>
      </section>
      {children}
      {barra && (
        <BarraDaEscolha
          ref={refBarra}
          barra={barra}
          tipo={quadras.find((q) => q.id === barra.quadraId)?.tipo ?? "society"}
          dia={dados.dia}
          volta={volta}
          motivo={rascunho && rascunho.dono === dono ? rascunho.motivo : null}
          aoEscrever={(motivo) => dono !== null && setRascunho({ dono, motivo })}
          aoAgir={aoAgir}
          passos={{
            cancelar: passo(cancelando(true), () => "barra-texto"),
            manter: passo(cancelando(false), () => "barra-cancelar"),
            todos: passo(livresDoDia(barra.quadraId, blocos), () => "barra-texto"),
            fechar: passo(NADA, focoNoBloco),
          }}
        />
      )}
    </>
  );
}
