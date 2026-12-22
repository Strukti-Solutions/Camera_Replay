"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import { acaoDoHorario, hrefDoHorario, hrefReservar } from "@/app/a/[slug]/apresentacao";
import type { HorarioDoDia } from "@/app/lib/disponibilidade";
import { textoMinutos } from "@/app/lib/horarios";
import { textoDeCentavos } from "@/app/lib/precos";
import type { Eixo, LinhaDoQuadro } from "@/app/quadro-home";
import { MiniaturaDaQuadra, SeloReplay } from "./miniatura-quadra";

type Selecao = { quadra: string; inicio: number; qtd: number };

// As regras de somar e tirar horário são as da página da arena.
const comoDoDia = (l: LinhaDoQuadro): HorarioDoDia[] =>
  l.horarios.map((h) => ({
    horario: { id: String(h.inicio), diaSemana: 0, inicio: h.inicio, fim: h.fim, precoCentavos: h.precoCentavos },
    livre: h.livre,
  }));

const precoCurto = (centavos: number) => textoDeCentavos(centavos).replace(/,00$/, "");

// Quadro de horários livres: uma linha por quadra. Cada horário é um link para a
// arena com ele já escolhido; com JavaScript, tocar marca aqui mesmo (até 4
// seguidos) e a barra de baixo leva à reserva.
export function QuadroDeHorarios({
  linhas, eixo, dia, diaExtenso,
}: {
  linhas: LinhaDoQuadro[];
  eixo: Eixo;
  dia: string;
  diaExtenso: string;
}) {
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const total = eixo.ate - eixo.de;
  const pct = (min: number) => `${((min / total) * 100).toFixed(3)}%`;

  const tocar = (e: MouseEvent, l: LinhaDoQuadro, doDia: HorarioDoDia[], i: number) => {
    // Abrir em outra aba continua sendo um link comum.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const atual = selecao?.quadra === l.id ? selecao : null;
    const acao = acaoDoHorario(doDia, atual, i);
    if (acao === "somar" && atual) setSelecao({ ...atual, qtd: atual.qtd + 1 });
    else if (acao === "tirar" && atual) setSelecao({ ...atual, qtd: atual.qtd - 1 });
    else if (acao === "desmarcar") setSelecao(null);
    else setSelecao({ quadra: l.id, inicio: doDia[i].horario.inicio, qtd: 1 });
  };

  const escolhida = selecao ? linhas.find((l) => l.id === selecao.quadra) : undefined;
  const primeiro = escolhida ? escolhida.horarios.findIndex((h) => h.inicio === selecao!.inicio) : -1;
  const seguidos = escolhida && primeiro >= 0 ? escolhida.horarios.slice(primeiro, primeiro + selecao!.qtd) : [];
  // Horário tomado por outra pessoa enquanto a tela estava aberta: a escolha cai.
  const itens = seguidos.length === selecao?.qtd && seguidos.every((h) => h.livre) ? seguidos : [];

  return (
    <>
      <div className="qh">
        <div className="qh-regua" aria-hidden="true">
          <span>Toque no horário para reservar</span>
          <ol>
            {eixo.horas.map((h) => (
              <li key={h} style={{ left: pct(h - eixo.de) }}>
                {textoMinutos(h)}
              </li>
            ))}
          </ol>
        </div>
        <ul className="qh-linhas">
          {linhas.map((l) => {
            const doDia = comoDoDia(l);
            const nome = [l.arena.nome, l.nome, l.esporte].filter(Boolean).join(", ");
            const temVaga = l.horarios.some((h) => h.livre);
            // Bloco estreito demais para ler ou tocar: a linha vira lista, com a hora em cada um.
            const estreito = Math.min(...l.horarios.map((h) => h.fim - h.inicio)) / total < 0.095;
            return (
              <li key={l.id} className={estreito ? "qh-linha qh-corrida" : "qh-linha"}>
                <div className="qh-quem">
                  <MiniaturaDaQuadra tipo={l.tipo} camera={l.replay} />
                  <div>
                    <h3>
                      <a href={`/a/${encodeURIComponent(l.arena.slug)}`}>{l.arena.nome}</a>
                    </h3>
                    <p>{[l.nome, l.esporte].filter(Boolean).join(", ")}</p>
                    <p className="qh-local">
                      {l.arena.local && <span>{l.arena.local}</span>}
                      {l.replay && <SeloReplay>Com replay</SeloReplay>}
                    </p>
                  </div>
                </div>
                <ul className="qh-horarios" aria-label={`Horários: ${nome}${l.replay ? ", com replay" : ""}`}>
                  {l.horarios.map((h, i) => {
                    const lugar = { "--de": pct(h.inicio - eixo.de), "--tam": pct(h.fim - h.inicio) } as CSSProperties;
                    if (!h.livre) {
                      return (
                        <li key={h.inicio} className="qh-ocupado" style={lugar}>
                          <span className="so-leitor">{textoMinutos(h.inicio)}, ocupado</span>
                        </li>
                      );
                    }
                    const marcado = itens.includes(h);
                    // Só o horário que não é de hora cheia precisa se explicar na régua.
                    const quebrado = h.inicio % 60 !== 0 || h.fim - h.inicio !== 60;
                    return (
                      <li key={h.inicio} style={lugar}>
                        <a
                          className={quebrado ? "qh-livre qh-quebrado" : "qh-livre"}
                          href={hrefDoHorario({ slug: l.arena.slug, quadra: l.id, dia }, doDia, null, i)}
                          aria-current={marcado ? "true" : undefined}
                          aria-label={`${textoMinutos(h.inicio)} às ${textoMinutos(h.fim)}, ${textoDeCentavos(h.precoCentavos)}`}
                          onClick={(e) => tocar(e, l, doDia, i)}
                        >
                          <b>{textoMinutos(h.inicio)}</b>
                          <span>{precoCurto(h.precoCentavos)}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
                {!temVaga && <p className="qh-lotada">Sem horário livre neste período.</p>}
              </li>
            );
          })}
        </ul>
        <p className="qh-legenda">
          <span>Toque em dois horários seguidos para jogar mais tempo.</span>
          <span className="qh-legenda-riscado">Riscado: ocupado</span>
        </p>
      </div>
      <div className="qh-barra" role="status">
        {escolhida && itens.length > 0 && (
          <div className="miolo-largo qh-barra-miolo">
            <p>
              <b>
                {textoMinutos(itens[0].inicio)} às {textoMinutos(itens[itens.length - 1].fim)}
                <span className="qh-barra-dia">, {diaExtenso.toLowerCase()}</span>
              </b>
              <span>
                {[escolhida.arena.nome, escolhida.nome].join(", ")}
                {escolhida.replay && ". Com replay"}
              </span>
            </p>
            <strong>{precoCurto(itens.reduce((t, h) => t + h.precoCentavos, 0))}</strong>
            <a
              className="botao botao-cheio"
              href={hrefReservar({ quadra: escolhida.id, dia, inicio: itens[0].inicio, qtd: itens.length })}
            >
              Reservar
            </a>
          </div>
        )}
      </div>
    </>
  );
}
