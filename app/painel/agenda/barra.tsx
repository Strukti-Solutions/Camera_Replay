"use client";

import { useActionState, useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode, type RefObject } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { MiniaturaDaQuadra } from "@/app/componentes/miniatura-quadra";
import { comRede } from "../com-rede";
import { IconeFechar } from "../icones";
import { bloquearAction, cancelarReservaDonoAction, removerBloqueioAction, type EstadoAgenda } from "./actions";
import type { Barra } from "./escolha";
import { MSG_FALTA_MOTIVO, MSG_TENTE_DE_NOVO } from "./mensagens";

export type Passo = { href: string; onClick: (e: MouseEvent<HTMLAnchorElement>) => void };
export type PassosDaBarra = Record<"cancelar" | "manter" | "todos" | "fechar", Passo>;

type Comum = {
  volta: string;
  motivo: string | null; // null: nada escrito ainda nesta tela
  aoEscrever: (motivo: string) => void;
  aoAgir: (emCurso: boolean) => void;
};

export type PropsDaBarra = Comum & { ref: RefObject<HTMLElement | null>; barra: Barra; tipo: TipoDeQuadra; dia: string; passos: PassosDaBarra };

const SEM_ERRO: EstadoAgenda = { erro: null, campo: null, motivo: "" };
const semRede = (dados: FormData): EstadoAgenda => ({ erro: MSG_TENTE_DE_NOVO, campo: null, motivo: String(dados.get("motivo") ?? "") });

// Enquanto a ação corre, a tela segura a escolha. Se ela for recusada, o foco volta para
// onde se corrige: o botão desligado durante a espera o perde.
function useAcao(acao: typeof bloquearAction, aoAgir: Comum["aoAgir"]) {
  const [estado, enviar, pendente] = useActionState(comRede(acao, semRede), SEM_ERRO);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (pendente) aoAgir(true);
  }, [pendente, aoAgir]);
  useEffect(() => {
    if (estado.erro === null) return;
    aoAgir(false);
    form.current?.querySelector<HTMLElement>(estado.campo ? "input[name=motivo]" : "button")?.focus();
  }, [estado, aoAgir]);
  return { estado, enviar, pendente, form };
}

// O teclado do celular cobre a página sem encolhê-la, e a barra ficaria atrás dele: com um
// campo dela em foco, ela sobe o que falta. A volta só vem quando o teclado fecha, nunca no
// toque que tira o foco do campo: o botão fugiria do dedo.
function useAcimaDoTeclado(barra: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vista = window.visualViewport, el = barra.current;
    if (!vista || !el) return;
    let subiu = 0;
    const acompanhar = () => {
      const escrevendo = document.activeElement instanceof HTMLInputElement && el.contains(document.activeElement);
      const coberto = subiu + el.getBoundingClientRect().bottom - (vista.offsetTop + vista.height);
      subiu = escrevendo ? Math.max(0, Math.round(coberto)) : 0;
      el.style.setProperty("--teclado", `${subiu}px`);
    };
    vista.addEventListener("resize", acompanhar);
    vista.addEventListener("scroll", acompanhar);
    return () => {
      vista.removeEventListener("resize", acompanhar);
      vista.removeEventListener("scroll", acompanhar);
    };
  }, [barra]);
}

function Enviar({ pendente, classe, children }: { pendente: boolean; classe: string; children: ReactNode }) {
  return (
    <button type="submit" className={classe} disabled={pendente}>
      {pendente ? "Aguarde…" : children}
    </button>
  );
}

function CampoMotivo({ id, rotulo, erro, ...input }: { id: string; rotulo: string; erro: string | null } & ComponentProps<"input">) {
  return (
    <div className="campo">
      <label htmlFor={id}>{erro ?? rotulo}</label>
      <input id={id} name="motivo" type="text" autoComplete="off" aria-invalid={erro ? true : undefined} {...input} />
    </div>
  );
}

// O erro do servidor no campo some assim que o texto muda.
const erroNoCampo = (estado: EstadoAgenda, texto: string) => (estado.campo === "motivo" && texto.trim() === estado.motivo ? estado.erro : null);

function Cancelar({ id, manter, volta, motivo, aoEscrever, aoAgir }: Comum & { id: string; manter: Passo }) {
  const { estado, enviar, pendente, form } = useAcao(cancelarReservaDonoAction, aoAgir);
  const texto = motivo ?? estado.motivo;
  return (
    <form ref={form} action={enviar} noValidate className="pn-barra-form">
      <input type="hidden" name="reservaId" value={id} />
      <input type="hidden" name="volta" value={volta} />
      <CampoMotivo
        id="motivo-cancelar"
        rotulo="Motivo para o jogador (opcional)"
        erro={erroNoCampo(estado, texto)}
        maxLength={120} // MOTIVO_CANCELAMENTO_MAX em app/lib/reservas.ts
        placeholder="Ex.: Quadra em manutenção"
        value={texto}
        onChange={(e) => aoEscrever(e.target.value)}
      />
      <div className="pn-barra-acoes">
        <Enviar pendente={pendente} classe="botao botao-perigo-cheio">Cancelar reserva</Enviar>
        <a className="botao" {...manter}>Manter</a>
      </div>
      <p className="erro-form" role="alert">{estado.campo ? null : estado.erro}</p>
    </form>
  );
}

function Bloquear({ barra, dia, volta, motivo, aoEscrever, aoAgir }: Comum & { barra: Extract<Barra, { tipo: "livres" }>; dia: string }) {
  const { estado, enviar, pendente, form } = useAcao(bloquearAction, aoAgir);
  const [falta, setFalta] = useState(false);
  const texto = motivo ?? estado.motivo;
  return (
    <form
      ref={form}
      action={enviar}
      noValidate
      className="pn-barra-form"
      onSubmit={(e) => {
        if (texto.trim() !== "") return;
        e.preventDefault();
        setFalta(true);
        form.current?.querySelector<HTMLElement>("input[name=motivo]")?.focus();
      }}
    >
      <input type="hidden" name="quadraId" value={barra.quadraId} />
      <input type="hidden" name="dia" value={dia} />
      <input type="hidden" name="volta" value={volta} />
      {barra.h.map((h) => (
        <input key={h} type="hidden" name="h" value={h} />
      ))}
      <CampoMotivo
        id="motivo-bloquear"
        rotulo="Motivo do bloqueio"
        erro={falta ? MSG_FALTA_MOTIVO : erroNoCampo(estado, texto)}
        required
        maxLength={60} // MOTIVO_BLOQUEIO_MAX em app/lib/reservas.ts
        placeholder="Ex.: Reserva por telefone, João"
        value={texto}
        onChange={(e) => {
          aoEscrever(e.target.value);
          setFalta(false);
        }}
      />
      <div className="pn-barra-acoes">
        <Enviar pendente={pendente} classe="botao botao-cheio">{barra.botao}</Enviar>
      </div>
      <p className="erro-form" role="alert">{estado.campo ? null : estado.erro}</p>
    </form>
  );
}

function Desbloquear({ id, volta, aoAgir }: Pick<Comum, "volta" | "aoAgir"> & { id: string }) {
  const { estado, enviar, pendente, form } = useAcao(removerBloqueioAction, aoAgir);
  return (
    <form ref={form} action={enviar} noValidate className="pn-barra-acoes">
      <input type="hidden" name="reservaId" value={id} />
      <input type="hidden" name="volta" value={volta} />
      <p className="erro-form" role="alert">{estado.erro}</p>
      <Enviar pendente={pendente} classe="botao">Desbloquear</Enviar>
    </form>
  );
}

// "Horário escolhido": o que está selecionado no quadro e o que dá para fazer com ele. Os
// passos sem escrita (cancelar, manter, escolher todos, fechar) são links com a escolha no
// endereço; os que mudam algo são formulários. O `key` impede o erro de um item em outro.
export function BarraDaEscolha({ ref, barra, tipo, dia, passos, ...comum }: PropsDaBarra) {
  const cancelando = barra.tipo === "reserva" && barra.cancelando;
  const valor = barra.tipo === "bloqueio" || cancelando ? null : barra.valor;
  useAcimaDoTeclado(ref);
  return (
    <section ref={ref} className="pn-barra nao-imprimir" aria-label="Horário escolhido">
      <div className="pn-barra-miolo">
        <span className="pn-mini">
          <MiniaturaDaQuadra tipo={tipo} />
        </span>
        <div id="barra-texto" className="pn-barra-texto" tabIndex={-1}>
          <b>{cancelando ? barra.pergunta : barra.nome}</b>
          <p>{barra.onde}</p>
          {cancelando && <p>{barra.aviso}</p>}
          {barra.tipo === "livres" && barra.todos && <a {...passos.todos}>{barra.todos}</a>}
        </div>
        {valor && (
          <p className="pn-barra-valor">
            <strong>{valor}</strong>
            {barra.tipo === "reserva" && barra.pagamento}
          </p>
        )}
        {barra.tipo === "reserva" &&
          (cancelando ? (
            <Cancelar key={barra.id} id={barra.id} manter={passos.manter} {...comum} />
          ) : (
            <div className="pn-barra-acoes">
              {barra.pode ? (
                <a id="barra-cancelar" className="botao botao-perigo" {...passos.cancelar}>Cancelar reserva</a>
              ) : (
                <p className="pn-barra-estado">{barra.situacao}</p>
              )}
            </div>
          ))}
        {barra.tipo === "livres" && <Bloquear key={barra.quadraId} barra={barra} dia={dia} {...comum} />}
        {barra.tipo === "bloqueio" && barra.pode && (
          <Desbloquear key={barra.id} id={barra.id} volta={comum.volta} aoAgir={comum.aoAgir} />
        )}
        <a className="pn-fechar" aria-label="Fechar" {...passos.fechar}>
          <IconeFechar />
        </a>
      </div>
    </section>
  );
}
