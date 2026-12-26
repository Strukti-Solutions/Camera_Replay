"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import type { HorarioComId } from "@/app/lib/horarios";
import { destampar, jeitoDeRolar, useAlturaDaBarra } from "../../barra-de-baixo";
import { PainelLateral } from "../../lateral";
import { outraAba } from "../../outra-aba";
import { BarraDoHorario } from "./barra-do-horario";
import { CopiarUmDia } from "./copiar-dia";
import { NovoHorario } from "./novo-horario";
import { SemanaDaQuadra } from "./semana-da-quadra";

// "Horários e preços", com a barra do horário tocado. `children` é o resto da página: a barra
// precisa ser a última da coluna para ficar embaixo da tela do começo ao fim dela.
export function HorariosDaQuadra({
  quadraId, nome, tipo, horarios, reservasFuturas, diaInicial, children,
}: {
  quadraId: string;
  nome: string;
  tipo: TipoDeQuadra;
  horarios: HorarioComId[];
  reservasFuturas: Record<string, number>;
  diaInicial: number;
  children: ReactNode;
}) {
  const [dia, setDia] = useState(diaInicial);
  // O horário inteiro, e não só o id: ao apagar, ele sai da lista junto com a resposta do
  // servidor, e a barra precisa continuar aqui para recebê-la.
  const [escolha, setEscolha] = useState<{ horario: HorarioComId; apagando: boolean } | null>(null);
  const [painel, setPainel] = useState<"novo-horario" | "copiar-dia" | null>(null);
  const [mensagem, setMensagem] = useState("");
  const horario = escolha?.horario;

  const refBarra = useRef<HTMLElement>(null);
  const refMensagem = useRef<HTMLParagraphElement>(null);
  const aVista = useRef<HTMLElement | null>(null); // o horário que a barra não pode tampar
  const emCurso = useRef(false); // com uma ação no caminho, a escolha não muda
  const trocouODia = useRef(false);
  useAlturaDaBarra(refBarra, aVista, horario !== undefined);

  // O que falta fazer quando a barra ou o painel mudar na tela, e não antes (com o painel
  // aberto, nada atrás dele recebe foco): levar o foco, destampar, mostrar o aviso.
  const depois = useRef<(() => void) | null>(null);
  useEffect(() => {
    const fazer = depois.current;
    depois.current = null;
    fazer?.();
  }, [escolha, painel]);
  // O botão sempre está na tela; o horário e o nome do dia saem com o último horário da semana.
  const focar = (id: string, opcoes?: FocusOptions) =>
    (document.getElementById(id) ?? document.getElementById("novo-horario"))?.focus(opcoes);

  function escolher(h: HorarioComId, e: MouseEvent<HTMLButtonElement>) {
    if (emCurso.current) return;
    if (h.id === horario?.id) return fechar();
    const bloco = e.currentTarget, peloTeclado = e.detail === 0;
    depois.current = () => {
      aVista.current = bloco;
      if (refBarra.current) destampar(bloco, refBarra.current);
      if (peloTeclado) focar("barra-texto"); // ela fica depois da semana inteira
    };
    setMensagem("");
    setDia(h.diaSemana);
    setEscolha({ horario: h, apagando: false });
  }

  function fechar() {
    if (emCurso.current || !horario) return;
    depois.current = () => focar(`h-${horario.id}`);
    setEscolha(null);
  }

  function pedirParaApagar(apagando: boolean) {
    if (!escolha) return;
    depois.current = () => focar(apagando ? "barra-texto" : "barra-apagar");
    setEscolha({ ...escolha, apagando });
  }

  // O foco volta para onde estava, e a página só rola se o aviso não estiver à vista.
  function concluir(texto: string, foco: string) {
    depois.current = () => {
      focar(foco, { preventScroll: true });
      refMensagem.current?.scrollIntoView({ block: "nearest", behavior: jeitoDeRolar() });
    };
    setMensagem(texto);
    setEscolha(null);
    setPainel(null);
  }

  function trocarDia(d: number, e: MouseEvent<HTMLAnchorElement>) {
    if (outraAba(e)) return;
    e.preventDefault();
    if (emCurso.current) return;
    trocouODia.current = true;
    setDia(d);
    setEscolha(null);
    setMensagem("");
  }
  // O dia escolhido fica no endereço, para quem recarregar a página. O estado do Next vai junto:
  // sem ele, a troca conta como navegação, e a resposta que estiver a caminho (uma foto, o nome,
  // um lance) é jogada fora. Como o Next não fica sabendo do novo endereço, ele põe o antigo de
  // volta a cada resposta, que sempre traz `horarios` novo.
  useEffect(() => {
    if (trocouODia.current) window.history.replaceState(window.history.state, "", `?semana=${dia}`);
  }, [dia, horarios]);

  function abrirPainel(qual: "novo-horario" | "copiar-dia") {
    if (emCurso.current) return;
    setMensagem("");
    setEscolha(null);
    setPainel(qual);
  }
  function fecharPainel() {
    if (emCurso.current || !painel) return;
    depois.current = () => focar(painel);
    setPainel(null);
  }
  const agir = (sim: boolean) => {
    emCurso.current = sim;
  };

  useEffect(() => {
    if (!horario) return;
    const tecla = (e: KeyboardEvent) => {
      // Num campo de fora da barra (o nome da quadra), Esc é dele.
      const deFora = e.target instanceof HTMLInputElement && !refBarra.current?.contains(e.target);
      if (e.key === "Escape" && !e.defaultPrevented && !e.isComposing && !deFora) fechar();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  });

  // Quem fecha o painel volta para este botão, que muda de lugar quando a semana está vazia.
  const novoHorario = (
    <button id="novo-horario" type="button" className="botao botao-cheio" onClick={() => abrirPainel("novo-horario")}>
      Novo horário
    </button>
  );

  return (
    <>
      <section id="horarios" className="pn-painel" aria-labelledby="titulo-horarios">
        <div className="pn-secao-cabeca">
          <h2 id="titulo-horarios">Horários e preços</h2>
          {horarios.length > 0 && (
            <div className="pn-secao-acoes">
              <button id="copiar-dia" type="button" className="botao" onClick={() => abrirPainel("copiar-dia")}>
                Copiar um dia
              </button>
              {novoHorario}
            </div>
          )}
        </div>
        <p ref={refMensagem} className="pn-feito" role="status">
          {mensagem}
        </p>
        {horarios.length === 0 ? (
          <div className="pn-semana-vazia">
            <p>Nenhum horário ainda. Sem horários, a quadra não recebe reservas.</p>
            {novoHorario}
          </div>
        ) : (
          <SemanaDaQuadra horarios={horarios} dia={dia} escolhido={horario?.id ?? null} aoEscolher={escolher} aoTrocarDia={trocarDia} />
        )}
      </section>
      {children}
      {horario && escolha && (
        <BarraDoHorario
          ref={refBarra}
          tipo={tipo}
          nome={nome}
          horario={horario}
          doDia={horarios.filter((h) => h.diaSemana === horario.diaSemana)}
          reservas={reservasFuturas[horario.id] ?? 0}
          apagando={escolha.apagando}
          aoPedirParaApagar={() => pedirParaApagar(true)}
          aoManter={() => pedirParaApagar(false)}
          aoFechar={fechar}
          aoAgir={agir}
          aoConcluir={(texto) => concluir(texto, escolha.apagando ? `dia-${horario.diaSemana}` : `h-${horario.id}`)}
        />
      )}
      {painel === "novo-horario" && (
        <PainelLateral titulo="Novo horário" aoFechar={fecharPainel}>
          <NovoHorario
            quadraId={quadraId}
            diaInicial={dia}
            horarios={horarios}
            aoAgir={agir}
            aoConcluir={(texto, criadoEm) => {
              setDia(criadoEm); // no celular, só o dia aberto aparece
              concluir(texto, painel);
            }}
          />
        </PainelLateral>
      )}
      {painel === "copiar-dia" && (
        <PainelLateral titulo="Copiar um dia" aoFechar={fecharPainel}>
          <CopiarUmDia
            quadraId={quadraId}
            diaInicial={dia}
            horarios={horarios}
            aoAgir={agir}
            aoConcluir={(texto) => concluir(texto, painel)}
          />
        </PainelLateral>
      )}
    </>
  );
}
