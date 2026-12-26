"use client";

import { useState, type KeyboardEvent } from "react";
import { DURACOES_FIXOS, type HorarioComId } from "@/app/lib/horarios";
import { useAcaoDeHorario } from "./acao";
import { criarFixosAction, criarHorarioAction } from "./actions";
import { CamposDoHorario, EscolhaDoDia } from "./campos";
import { rotuloDuracao } from "./horarios-apresentacao";
import {
  conferirRascunho, erroNoPreco, previaDoLote, primeiroDaSugestao, sugestaoDeHorario, type Lote, type Rascunho,
} from "./semana";

type Aba<T> = {
  quadraId: string;
  dia: number;
  doDia: HorarioComId[];
  v: T;
  aoMudar: (v: T) => void;
  aoTrocarDia: (dia: number) => void;
  aoAgir: (emCurso: boolean) => void;
  aoConcluir: (mensagem: string) => void;
};

function VariosDeUmaVez({ quadraId, dia, doDia, v, aoMudar, aoTrocarDia, aoAgir, aoConcluir }: Aba<Lote>) {
  const criar = useAcaoDeHorario(criarFixosAction, aoConcluir, aoAgir);
  const previa = previaDoLote({ diaSemana: dia, ...v }, doDia);
  const erroPreco = erroNoPreco(v.preco);
  const mudar = (parte: Partial<Lote>) => criar.mexer(() => aoMudar({ ...v, ...parte }));
  return (
    <form {...criar.form} className="pn-lateral-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <EscolhaDoDia rotulo="Dia da semana" dia={dia} aoMudar={(d) => criar.mexer(() => aoTrocarDia(d))} />
      <div className="pn-par">
        <div className="campo">
          <label htmlFor="varios-das">Das</label>
          <input id="varios-das" name="das" type="time" required value={v.das} onChange={(e) => mudar({ das: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor="varios-ate">Até</label>
          <input id="varios-ate" name="ate" type="time" required value={v.ate} onChange={(e) => mudar({ ate: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor="varios-duracao">Cada um dura</label>
          <select id="varios-duracao" name="duracao" value={v.duracao} onChange={(e) => mudar({ duracao: Number(e.target.value) })}>
            {DURACOES_FIXOS.map((d) => (
              <option key={d} value={d}>
                {rotuloDuracao(d)}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="varios-preco">Preço (R$)</label>
          <input
            id="varios-preco"
            name="preco"
            type="text"
            inputMode="decimal"
            maxLength={15}
            autoComplete="off"
            placeholder="80,00"
            required
            value={v.preco}
            aria-invalid={erroPreco !== null || undefined}
            aria-describedby={erroPreco ? "varios-erro" : undefined}
            onChange={(e) => mudar({ preco: e.target.value })}
          />
        </div>
      </div>
      <p id="varios-erro" className="erro-form" role="alert">
        {erroPreco ?? criar.erro}
      </p>
      <div className="pn-previa">
        {previa.itens.length > 0 && (
          <ul aria-label="Horários que serão criados">
            {previa.itens.map(({ texto, bate }) => (
              <li key={texto} className={bate ? "pn-bate" : undefined}>
                {texto}
                {bate && <span className="so-leitor">, já existe outro nessa hora</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="pn-dica" role="status">
          {previa.itens.length === 0 ? "Escolha horas em que caiba pelo menos um horário." : previa.aviso}
        </p>
      </div>
      <button type="submit" className="botao botao-cheio" disabled={criar.pendente || previa.criar === 0 || erroPreco !== null}>
        {criar.pendente ? "Aguarde…" : previa.botao}
      </button>
    </form>
  );
}

function UmHorario({ quadraId, dia, doDia, v, aoMudar, aoTrocarDia, aoAgir, aoConcluir }: Aba<Rascunho>) {
  const criar = useAcaoDeHorario(criarHorarioAction, aoConcluir, aoAgir);
  const { erro } = conferirRascunho(v, dia, doDia);
  return (
    <form {...criar.form} className="pn-lateral-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <EscolhaDoDia rotulo="Dia da semana" dia={dia} aoMudar={(d) => criar.mexer(() => aoTrocarDia(d))} />
      <div className="pn-trio">
        <CamposDoHorario prefixo="um" v={v} erro={erro} aoMudar={(novo) => criar.mexer(() => aoMudar(novo))} />
      </div>
      <p id="um-erro" className="erro-form" role="alert">
        {erro?.erro ?? criar.erro}
      </p>
      <button type="submit" className="botao botao-cheio" disabled={criar.pendente || erro !== null}>
        {criar.pendente ? "Aguarde…" : "Criar horário"}
      </button>
    </form>
  );
}

const ABAS = [["varios", "Vários de uma vez"], ["um", "Um horário"]] as const;

// O painel "Novo horário". Cada aba guarda o que foi escrito nela; enquanto nada foi, vale a
// sugestão do dia escolhido.
export function NovoHorario({
  quadraId, diaInicial, horarios, aoAgir, aoConcluir,
}: {
  quadraId: string;
  diaInicial: number;
  horarios: HorarioComId[];
  aoAgir: (emCurso: boolean) => void;
  aoConcluir: (mensagem: string, dia: number) => void;
}) {
  const [aba, setAba] = useState<"varios" | "um">("varios");
  const [dia, setDia] = useState(diaInicial);
  const [lote, setLote] = useState<Lote | null>(null);
  const [um, setUm] = useState<Rascunho | null>(null);
  const [enviando, setEnviando] = useState(false); // trocar de aba agora tiraria da tela quem recebe a resposta
  const agir = (sim: boolean) => {
    setEnviando(sim);
    aoAgir(sim);
  };
  const doDia = horarios.filter((h) => h.diaSemana === dia);
  const sugestao = sugestaoDeHorario(doDia);
  const comum = { quadraId, dia, doDia, aoTrocarDia: setDia, aoAgir: agir, aoConcluir: (texto: string) => aoConcluir(texto, dia) };

  function seta(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const outra = aba === "um" ? "varios" : "um";
    setAba(outra);
    document.getElementById(`aba-${outra}`)?.focus();
  }

  return (
    <>
      <div className="pn-guias" role="tablist" aria-label="Como criar" onKeyDown={seta}>
        {ABAS.map(([id, rotulo]) => (
          <button
            key={id}
            id={`aba-${id}`}
            type="button"
            role="tab"
            aria-selected={aba === id}
            aria-controls="aba-conteudo"
            tabIndex={aba === id ? 0 : -1}
            disabled={enviando}
            onClick={() => setAba(id)}
          >
            {rotulo}
          </button>
        ))}
      </div>
      <div id="aba-conteudo" role="tabpanel" aria-labelledby={`aba-${aba}`}>
        {aba === "varios" ? (
          <VariosDeUmaVez {...comum} v={lote ?? sugestao} aoMudar={setLote} />
        ) : (
          <UmHorario {...comum} v={um ?? primeiroDaSugestao(sugestao)} aoMudar={setUm} />
        )}
      </div>
    </>
  );
}
