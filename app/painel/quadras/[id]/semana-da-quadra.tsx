import type { CSSProperties, MouseEvent } from "react";
import { textoMinutos, type HorarioComId } from "@/app/lib/horarios";
import { NOMES_DIAS } from "@/app/lib/precos";
import { NOME_CURTO } from "../../agenda/dias";
import { intervaloAs, textoValor } from "../../textos";
import { eixoDaSemana, nomeDoHorario, ORDEM_DIAS, semanaEmSequencia, textoContagem } from "./semana";

const lugar = (v: Record<`--${string}`, string>) => v as CSSProperties;

type Props = {
  horarios: HorarioComId[]; // da semana toda; pelo menos um
  dia: number; // o aberto em tela estreita
  escolhido: string | null;
  aoEscolher: (h: HorarioComId, e: MouseEvent<HTMLButtonElement>) => void;
  aoTrocarDia: (dia: number, e: MouseEvent<HTMLAnchorElement>) => void;
};

// A semana de uma quadra, com o preço de cada horário. Um HTML só: no computador, uma linha
// por dia na mesma régua de horas; em tela estreita, os dias viram abas e só um aparece.
export function SemanaDaQuadra({ horarios, dia, escolhido, aoEscolher, aoTrocarDia }: Props) {
  const eixo = eixoDaSemana(horarios) ?? { de: 0, ate: 1440 };
  const parte = (minutos: number) => `${((minutos / (eixo.ate - eixo.de)) * 100).toFixed(3)}%`;
  const horas = Array.from({ length: (eixo.ate - eixo.de) / 60 }, (_, i) => eixo.de + i * 60);
  const dias = ORDEM_DIAS.map((d) => ({ d, doDia: horarios.filter((h) => h.diaSemana === d) }));
  return (
    <>
      <nav aria-label="Dia da semana">
        <ol className="pn-semana-abas">
          {dias.map(({ d, doDia }) => (
            <li key={d}>
              <a
                href={`?semana=${d}#horarios`}
                aria-current={d === dia ? "true" : undefined}
                aria-label={`${NOMES_DIAS[d]}, ${textoContagem(doDia.length).toLowerCase()}`}
                onClick={(e) => aoTrocarDia(d, e)}
              >
                {NOME_CURTO[d]}
                <small>{doDia.length || "–"}</small>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className={semanaEmSequencia(horarios) ? "pn-semana pn-semana-corrida" : "pn-semana"}>
        <ol className="pn-semana-regua" aria-hidden="true">
          {horas.map((m) => (
            <li key={m} style={lugar({ "--de": parte(m - eixo.de) })}>
              {textoMinutos(m)}
            </li>
          ))}
        </ol>
        {dias.map(({ d, doDia }) => (
          <section key={d} className={d === dia ? "pn-semana-dia pn-semana-aberto" : "pn-semana-dia"} aria-labelledby={`dia-${d}`}>
            <h3 id={`dia-${d}`} className="pn-semana-nome" tabIndex={-1}>
              {NOMES_DIAS[d]} <small>{textoContagem(doDia.length)}</small>
            </h3>
            <ol className="pn-semana-faixa">
              {doDia.map((h) => (
                <li key={h.id} style={lugar({ "--de": parte(h.inicio - eixo.de), "--tam": parte(h.fim - h.inicio) })}>
                  <button
                    id={`h-${h.id}`}
                    type="button"
                    className="pn-preco"
                    aria-pressed={h.id === escolhido}
                    aria-label={`${nomeDoHorario(h)}, ${textoValor(h.precoCentavos)}`}
                    onClick={(e) => aoEscolher(h, e)}
                  >
                    <small>{intervaloAs(h)}</small>
                    {textoValor(h.precoCentavos)}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
