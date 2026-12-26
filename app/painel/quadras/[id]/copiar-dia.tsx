"use client";

import { useState } from "react";
import type { HorarioComId } from "@/app/lib/horarios";
import { useAcaoDeHorario } from "./acao";
import { copiarDiaAction } from "./actions";
import { EscolhaDoDia } from "./campos";
import { nomeLongo, ORDEM_DIAS } from "./semana";

// O painel "Copiar um dia". Começa no dia aberto na tela ou, se ele está fechado, no primeiro
// dia que tem o que copiar.
export function CopiarUmDia({
  quadraId, diaInicial, horarios, aoAgir, aoConcluir,
}: {
  quadraId: string;
  diaInicial: number;
  horarios: HorarioComId[];
  aoAgir: (emCurso: boolean) => void;
  aoConcluir: (mensagem: string) => void;
}) {
  const abertos = ORDEM_DIAS.filter((d) => horarios.some((h) => h.diaSemana === d));
  const [de, setDe] = useState(abertos.includes(diaInicial) ? diaInicial : (abertos[0] ?? diaInicial));
  const [para, setPara] = useState<number[]>([]);
  const copiar = useAcaoDeHorario(copiarDiaAction, aoConcluir, aoAgir);
  return (
    <form {...copiar.form} className="pn-lateral-form">
      <input type="hidden" name="quadraId" value={quadraId} />
      <EscolhaDoDia
        rotulo="Copiar de"
        dia={de}
        abertos={abertos}
        aoMudar={(d) => {
          copiar.esquecer();
          setDe(d);
        }}
      />
      <fieldset className="pn-escolha-dias">
        <legend>Copiar para</legend>
        {ORDEM_DIAS.filter((d) => d !== de).map((d) => (
          <label key={d}>
            <input
              type="checkbox"
              name="destino"
              value={d}
              checked={para.includes(d)}
              onChange={(e) => {
                copiar.esquecer();
                setPara(e.target.checked ? [...para, d] : para.filter((x) => x !== d));
              }}
            />
            {nomeLongo(d)}
          </label>
        ))}
      </fieldset>
      <p className="pn-dica">Os horários que já existem nesses dias ficam como estão.</p>
      <p className="erro-form" role="alert">
        {copiar.erro}
      </p>
      <button type="submit" className="botao botao-cheio" disabled={copiar.pendente}>
        {copiar.pendente ? "Aguarde…" : "Copiar horários"}
      </button>
    </form>
  );
}
