"use client";

import { useActionState, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { irmaosAtrasDoMapa } from "@/app/componentes/mapa-arenas-calculo";
import {
  chocam, DURACOES_FIXOS, gerarFixos, minutosDeTexto, primeiroChoque, separarChoques, textoIntervalo,
  textoMinutos, validarHorario, type HorarioComId,
} from "@/app/lib/horarios";
import { NOMES_DIAS } from "@/app/lib/precos";
import { destampar, jeitoDeRolar, useAlturaDaBarra } from "../../barra-de-baixo";
import { outraAba } from "../../outra-aba";
import { copiarDiaAction, criarFixosAction, criarHorarioAction, type EstadoHorario } from "./actions";
import { BarraDoHorario } from "./barra-do-horario";
import { rotuloDuracao } from "./horarios-apresentacao";
import { ORDEM_DIAS, type Rascunho } from "./semana";
import { SemanaDaQuadra } from "./semana-da-quadra";

const minusculo = (d: number) => NOMES_DIAS[d].toLowerCase();

const INICIAL: EstadoHorario = { erro: null, mensagem: null, versao: 0 };

// useActionState + aviso de conclusão: cada resposta traz uma `versao` nova;
// sem erro, o pai recebe a mensagem de sucesso (fecha o painel, mostra o texto).
function useAcao(
  acao: (estado: EstadoHorario, form: FormData) => Promise<EstadoHorario>,
  aoConcluir: (mensagem: string) => void,
) {
  const [estado, formAction, pendente] = useActionState(acao, INICIAL);
  const ultimo = useRef(aoConcluir);
  useEffect(() => {
    ultimo.current = aoConcluir;
  });
  useEffect(() => {
    if (estado.versao > 0 && !estado.erro) ultimo.current(estado.mensagem ?? "");
  }, [estado]);
  return [estado, formAction, pendente] as const;
}

// Início/fim digitados: erro de forma, choque com outro horário do dia, ou nada.
function analisar(dia: number, inicioT: string, fimT: string, horarios: HorarioComId[], ignorarId?: string) {
  const inicio = minutosDeTexto(inicioT);
  const fim = minutosDeTexto(fimT, true);
  if (inicio === null || fim === null) return { valido: false, erro: null, choque: null };
  const h = { diaSemana: dia, inicio, fim, precoCentavos: 100 };
  const erro = validarHorario(h);
  if (erro) return { valido: false, erro, choque: null };
  const choque = primeiroChoque(h, horarios, ignorarId);
  return { valido: !choque, erro: null, choque };
}

function MensagemChoque({ choque, erro }: { choque: HorarioComId | null; erro: string | null }) {
  return (
    <p className="hr-aviso" role="alert">
      {choque ? (
        <>Esse horário choca com <b>{textoIntervalo(choque)}</b>. Mude o início ou o fim.</>
      ) : (
        erro
      )}
    </p>
  );
}

// ---------- Painel lateral ----------

function PainelLateral({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const idTitulo = useId();

  // Foco entra no painel ao abrir; o que fica atrás vira inert (nem foco, nem
  // leitor de tela) enquanto ele está aberto. Só marca o que ainda não era inert.
  const sombra = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const atras = sombra.current
      ? irmaosAtrasDoMapa<Element>(sombra.current, document.body).filter((el) => !el.hasAttribute("inert"))
      : [];
    for (const el of atras) el.setAttribute("inert", "");
    return () => {
      for (const el of atras) el.removeAttribute("inert");
    };
  }, []);

  // Esc fecha; Tab fica dentro do painel.
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        aoFechar();
      } else if (e.key === "Tab" && ref.current) {
        const itens = Array.from(
          ref.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (itens.length === 0) return;
        const primeiro = itens[0], ultimo = itens[itens.length - 1];
        const ativo = document.activeElement;
        if (e.shiftKey && (ativo === primeiro || ativo === ref.current)) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && ativo === ultimo) {
          e.preventDefault();
          primeiro.focus();
        }
      }
    }
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  return (
    <div ref={sombra} className="hr-sombra" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div ref={ref} className="hr-painel" role="dialog" aria-modal="true" aria-labelledby={idTitulo} tabIndex={-1}>
        <div className="hr-painel-cabeca">
          <h3 id={idTitulo}>{titulo}</h3>
          <button type="button" className="botao hr-fechar" aria-label="Fechar painel" onClick={aoFechar}>
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------- Campos de um horário ----------

function CamposHorario({
  prefixo, v, aoMudar, invalido,
}: {
  prefixo: string; v: Rascunho; invalido: boolean;
  aoMudar: (campo: keyof Rascunho, valor: string) => void;
}) {
  return (
    <div className="hr-linha3">
      <div className="campo">
        <label htmlFor={`${prefixo}-inicio`}>Início</label>
        <input id={`${prefixo}-inicio`} name="inicio" type="time" required value={v.inicio}
          aria-invalid={invalido || undefined} onChange={(e) => aoMudar("inicio", e.target.value)} />
      </div>
      <div className="campo">
        <label htmlFor={`${prefixo}-fim`}>Fim</label>
        <input id={`${prefixo}-fim`} name="fim" type="time" required value={v.fim}
          aria-invalid={invalido || undefined} onChange={(e) => aoMudar("fim", e.target.value)} />
      </div>
      <div className="campo">
        <label htmlFor={`${prefixo}-preco`}>Preço (R$)</label>
        <input id={`${prefixo}-preco`} name="preco" type="text" inputMode="decimal" maxLength={15} required
          placeholder="80,00" value={v.preco} onChange={(e) => aoMudar("preco", e.target.value)} />
      </div>
    </div>
  );
}

// ---------- Novo: um horário ou vários fixos ----------

function UmHorario({
  quadraId, dia, horarios, v, setV, aoConcluir,
}: {
  quadraId: string; dia: number; horarios: HorarioComId[]; v: Rascunho;
  setV: (f: (x: Rascunho) => Rascunho) => void; aoConcluir: (m: string) => void;
}) {
  const [estado, acao, pendente] = useAcao(criarHorarioAction, aoConcluir);
  const a = analisar(dia, v.inicio, v.fim, horarios);
  return (
    <form action={acao} className="hr-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <input type="hidden" name="dia" value={dia} />
      <CamposHorario prefixo="um" v={v} invalido={!a.valido && (a.choque !== null || a.erro !== null)}
        aoMudar={(c, valor) => setV((x) => ({ ...x, [c]: valor }))} />
      <MensagemChoque choque={a.choque} erro={a.erro} />
      <p className="erro-form" role="alert">{estado.erro}</p>
      <div className="hr-linha-botoes">
        <button type="submit" className="botao botao-cheio" disabled={pendente || !a.valido}>
          {pendente ? "Adicionando…" : "Adicionar"}
        </button>
      </div>
    </form>
  );
}

type Fixos = { das: string; ate: string; duracao: number; preco: string };

function VariosFixos({
  quadraId, dia, horarios, v, setV, aoConcluir,
}: {
  quadraId: string; dia: number; horarios: HorarioComId[]; v: Fixos;
  setV: (f: (x: Fixos) => Fixos) => void; aoConcluir: (m: string) => void;
}) {
  const [estado, acao, pendente] = useAcao(criarFixosAction, aoConcluir);
  const das = minutosDeTexto(v.das);
  const ate = minutosDeTexto(v.ate, true);
  const lista = das !== null && ate !== null
    ? gerarFixos({ diaSemana: dia, das, ate, duracao: v.duracao, precoCentavos: 100 })
    : [];
  const doDia = horarios.filter((h) => h.diaSemana === dia);
  const { criar, pulados } = separarChoques(lista, doDia);
  const n = criar.length, p = pulados.length;
  return (
    <form action={acao} className="hr-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <input type="hidden" name="dia" value={dia} />
      <div className="hr-linha2">
        <div className="campo">
          <label htmlFor="fx-das">Das</label>
          <input id="fx-das" name="das" type="time" required value={v.das}
            onChange={(e) => setV((x) => ({ ...x, das: e.target.value }))} />
        </div>
        <div className="campo">
          <label htmlFor="fx-ate">Até</label>
          <input id="fx-ate" name="ate" type="time" required value={v.ate}
            onChange={(e) => setV((x) => ({ ...x, ate: e.target.value }))} />
        </div>
        <div className="campo">
          <label htmlFor="fx-duracao">Cada um dura</label>
          <select id="fx-duracao" name="duracao" value={v.duracao}
            onChange={(e) => setV((x) => ({ ...x, duracao: Number(e.target.value) }))}>
            {DURACOES_FIXOS.map((d) => <option key={d} value={d}>{rotuloDuracao(d)}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="fx-preco">Preço (R$)</label>
          <input id="fx-preco" name="preco" type="text" inputMode="decimal" maxLength={15} required placeholder="80,00"
            value={v.preco} onChange={(e) => setV((x) => ({ ...x, preco: e.target.value }))} />
        </div>
      </div>
      {lista.length > 0 ? (
        <ul className="hr-previa" aria-label="Prévia dos horários">
          {lista.map((h) => {
            const choca = doDia.some((e) => chocam(h, e));
            return (
              <li key={h.inicio} className={choca ? "hr-chip hr-chip-choca" : "hr-chip"}>
                {textoMinutos(h.inicio)}–{textoMinutos(h.fim)}
                {choca && <span className="so-leitor"> (choca)</span>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="suave" role="status">Escolha horas em que caiba pelo menos um horário.</p>
      )}
      {p > 0 && (
        <p className="hr-aviso" role="alert">
          {p === 1
            ? "1 horário choca com os que já existem e será pulado."
            : `${p} horários chocam com os que já existem e serão pulados.`}
        </p>
      )}
      <p className="erro-form" role="alert">{estado.erro}</p>
      <div className="hr-linha-botoes">
        <button type="submit" className="botao botao-cheio" disabled={pendente || n === 0}>
          {pendente ? "Criando…" : n === 0 ? "Criar horários" : `Criar ${n} ${n === 1 ? "horário" : "horários"}`}
        </button>
      </div>
    </form>
  );
}

function NovoHorario({
  quadraId, dia, horarios, aoConcluir,
}: { quadraId: string; dia: number; horarios: HorarioComId[]; aoConcluir: (m: string) => void }) {
  const [aba, setAba] = useState<"um" | "fixos">("um");
  const [um, setUm] = useState<Rascunho>({ inicio: "", fim: "", preco: "" });
  const [fixos, setFixos] = useState<Fixos>({ das: "07:00", ate: "22:00", duracao: 60, preco: "" });

  const abas = [["um", "Um horário"], ["fixos", "Vários fixos"]] as const;
  return (
    <>
      <div className="hr-abas" role="tablist" aria-label="Como criar"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const novo = aba === "um" ? "fixos" : "um";
            setAba(novo);
            document.getElementById(`aba-${novo}`)?.focus();
          }
        }}>
        {abas.map(([id, rotulo]) => (
          <button key={id} id={`aba-${id}`} type="button" role="tab" aria-selected={aba === id}
            aria-controls={`painel-${id}`} tabIndex={aba === id ? 0 : -1} className="hr-aba"
            onClick={() => setAba(id)}>
            {rotulo}
          </button>
        ))}
      </div>
      <div id={`painel-${aba}`} role="tabpanel" aria-labelledby={`aba-${aba}`}>
        {aba === "um" ? (
          <UmHorario quadraId={quadraId} dia={dia} horarios={horarios} v={um} setV={setUm} aoConcluir={aoConcluir} />
        ) : (
          <VariosFixos quadraId={quadraId} dia={dia} horarios={horarios} v={fixos} setV={setFixos}
            aoConcluir={aoConcluir} />
        )}
      </div>
    </>
  );
}

// ---------- Copiar o dia ----------

function CopiarDia({ quadraId, dia, aoConcluir }: { quadraId: string; dia: number; aoConcluir: (m: string) => void }) {
  const [estado, acao, pendente] = useAcao(copiarDiaAction, aoConcluir);
  // Controlados: o React 19 limpa o formulário após a ação, e o erro não pode perder a escolha.
  const [marcados, setMarcados] = useState<number[]>([]);
  return (
    <form action={acao} className="hr-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <input type="hidden" name="dia" value={dia} />
      <fieldset className="dias">
        <legend>Copiar para</legend>
        {ORDEM_DIAS.filter((d) => d !== dia).map((d) => (
          <label key={d} className="dia">
            <input type="checkbox" name="destino" value={d} checked={marcados.includes(d)}
              onChange={(e) => setMarcados((m) => (e.target.checked ? [...m, d] : m.filter((x) => x !== d)))} />
            {NOMES_DIAS[d]}
          </label>
        ))}
      </fieldset>
      <p className="suave">Horários que chocam com os do dia de destino são pulados.</p>
      <p className="erro-form" role="alert">{estado.erro}</p>
      <div className="hr-linha-botoes">
        <button type="submit" className="botao botao-cheio" disabled={pendente}>
          {pendente ? "Copiando…" : "Copiar"}
        </button>
      </div>
    </form>
  );
}

// ---------- Tela ----------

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
    setDia(d);
    setEscolha(null);
    setMensagem("");
    window.history.replaceState(null, "", `?semana=${d}`);
  }

  function abrirPainel(qual: "novo-horario" | "copiar-dia") {
    if (emCurso.current) return;
    setMensagem("");
    setEscolha(null);
    setPainel(qual);
  }
  const fecharPainel = () => {
    if (painel) depois.current = () => focar(painel);
    setPainel(null);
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
          aoAgir={(sim) => {
            emCurso.current = sim;
          }}
          aoConcluir={(texto) => concluir(texto, escolha.apagando ? `dia-${horario.diaSemana}` : `h-${horario.id}`)}
        />
      )}
      {painel === "novo-horario" && (
        <PainelLateral titulo={`Novo horário · ${minusculo(dia)}`} aoFechar={fecharPainel}>
          <NovoHorario quadraId={quadraId} dia={dia} horarios={horarios} aoConcluir={(texto) => concluir(texto, painel)} />
        </PainelLateral>
      )}
      {painel === "copiar-dia" && (
        <PainelLateral titulo={`Copiar ${minusculo(dia)} para outros dias`} aoFechar={fecharPainel}>
          <CopiarDia quadraId={quadraId} dia={dia} aoConcluir={(texto) => concluir(texto, painel)} />
        </PainelLateral>
      )}
    </>
  );
}
