"use client";

import { useState, type RefObject } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import type { HorarioComId } from "@/app/lib/horarios";
import { BarraDeBaixo } from "../../barra-de-baixo";
import { IconeFechar } from "../../icones";
import { useAcaoDeHorario } from "./acao";
import { apagarHorarioAction, editarHorarioAction } from "./actions";
import { CamposDoHorario } from "./campos";
import { avisoReservas, precoParaCampo, valorHora } from "./horarios-apresentacao";
import { conferirRascunho, nomeDoHorario, perguntaDeApagar, type Rascunho } from "./semana";

type Props = {
  horario: HorarioComId;
  nome: string; // da quadra
  doDia: HorarioComId[];
  reservas: number; // por vir, neste horário
  apagando: boolean;
  aoPedirParaApagar: () => void;
  aoManter: () => void;
  aoFechar: () => void;
  aoAgir: (emCurso: boolean) => void;
  aoConcluir: (mensagem: string) => void;
};

// O escrito mora aqui, e não no formulário: "Apagar" e depois "Manter" não perde nada. O erro
// fica junto do título: a barra cresce para cima, e os campos e os botões não saem do lugar.
function Conteudo({
  horario, nome, doDia, reservas, apagando, aoPedirParaApagar, aoManter, aoFechar, aoAgir, aoConcluir,
}: Props) {
  const [v, setV] = useState<Rascunho>({
    inicio: valorHora(horario.inicio), fim: valorHora(horario.fim), preco: precoParaCampo(horario.precoCentavos),
  });
  const editar = useAcaoDeHorario(editarHorarioAction, aoConcluir, aoAgir);
  const apagar = useAcaoDeHorario(apagarHorarioAction, aoConcluir, aoAgir);
  const { pronto, erro } = conferirRascunho(v, horario.diaSemana, doDia, horario.id);
  const aviso = avisoReservas(reservas);
  return (
    <>
      <div id="barra-texto" className="pn-barra-texto" tabIndex={-1}>
        <b>{apagando ? perguntaDeApagar(horario) : nomeDoHorario(horario)}</b>
        <p>{nome}</p>
        {aviso && <p>{aviso}</p>}
        <p id="barra-erro" className="erro-form" role="alert">
          {apagando ? apagar.erro : (erro?.erro ?? editar.erro)}
        </p>
      </div>
      {apagando ? (
        <form ref={apagar.form} action={apagar.enviar} className="pn-barra-acoes">
          <input type="hidden" name="horarioId" value={horario.id} />
          <button type="submit" className="botao botao-perigo-cheio" disabled={apagar.pendente}>
            {apagar.pendente ? "Aguarde…" : "Apagar"}
          </button>
          <button
            type="button"
            className="botao"
            disabled={apagar.pendente}
            onClick={() => {
              apagar.esquecer();
              aoManter();
            }}
          >
            Manter
          </button>
        </form>
      ) : (
        <form ref={editar.form} action={editar.enviar} noValidate className="pn-barra-form pn-barra-horario">
          <input type="hidden" name="horarioId" value={horario.id} />
          <CamposDoHorario
            prefixo="barra"
            v={v}
            erro={erro}
            aoMudar={(novo) => {
              editar.esquecer();
              setV(novo);
            }}
          />
          <div className="pn-barra-acoes">
            <button type="submit" className="botao botao-cheio" disabled={editar.pendente || !pronto}>
              {editar.pendente ? "Aguarde…" : "Salvar"}
            </button>
            <button id="barra-apagar" type="button" className="botao botao-perigo" disabled={editar.pendente} onClick={aoPedirParaApagar}>
              Apagar
            </button>
          </div>
        </form>
      )}
      <button type="button" className="pn-fechar" aria-label="Fechar" onClick={aoFechar}>
        <IconeFechar />
      </button>
    </>
  );
}

// O horário tocado na semana: mudar hora e preço, ou apagar. O `key` impede que o escrito
// num horário apareça em outro.
export function BarraDoHorario({ ref, tipo, ...resto }: Props & { ref: RefObject<HTMLElement | null>; tipo: TipoDeQuadra }) {
  return (
    <BarraDeBaixo ref={ref} tipo={tipo}>
      <Conteudo key={resto.horario.id} {...resto} />
    </BarraDeBaixo>
  );
}
