import type { CSSProperties, MouseEvent } from "react";
import Link from "next/link";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { MiniaturaDaQuadra } from "@/app/componentes/miniatura-quadra";
import { textoMinutos } from "@/app/lib/horarios";
import { CAMERA_NA_AGENDA, type EstadoCamera } from "../cameras";
import { mostrarPorInteiro } from "../foco";
import { IconeCamera } from "../icones";
import {
  alturaDaHora, blocosDoPeriodo, eixoDaAgenda, janelaDoPeriodo, linhaEmSequencia, marcasDaRegua, QUANDO, textosDoBloco, trecho,
  type Bloco, type PeriodoAgenda,
} from "./quadro";

export type QuadraDoQuadro = { id: string; nome: string; esporte: string; tipo: TipoDeQuadra; camera: EstadoCamera };

export type QuadroProps = {
  quadras: QuadraDoQuadro[];
  blocos: Bloco[]; // o dia inteiro; o período é recortado aqui
  periodo: PeriodoAgenda;
  minuto: number | null; // o agora, se o dia é hoje
  passou: boolean;
  diaDaSemana: number;
  escolhidos?: ReadonlySet<string>;
  hrefDo?: (b: Bloco) => string;
  aoTocar?: (e: MouseEvent<HTMLAnchorElement>, b: Bloco) => void;
};

const PISO: Record<TipoDeQuadra, "grama" | "areia" | "padel"> = { society: "grama", beach: "areia", volei: "areia", padel: "padel" };

const SELO: Record<EstadoCamera, string> = {
  "no-ar": "pn-selo pn-selo-no-ar",
  "sem-sinal": "pn-selo pn-selo-sem-sinal",
  "sem-camera": "pn-selo",
  "falta-botao": "pn-selo",
  "nunca-conectou": "pn-selo",
};

const CLASSE: Record<Bloco["tipo"], string> = {
  reserva: "pn-bloco pn-reserva",
  bloqueio: "pn-bloco pn-bloqueio",
  livre: "pn-bloco pn-livre",
  vago: "pn-bloco pn-vago",
};

const lugar = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
const juntas = (...classes: (string | false)[]) => classes.filter(Boolean).join(" ") || undefined;

function BlocoDoQuadro({
  b, quadra, href, escolhido, aoTocar,
}: { b: Bloco; quadra: string; href?: string; escolhido: boolean; aoTocar: QuadroProps["aoTocar"] }) {
  const { horario, valor, nome } = textosDoBloco(b, quadra);
  const classe = b.tipo === "reserva" && b.tempo === "passado" ? "pn-bloco pn-reserva pn-passou" : CLASSE[b.tipo];
  const comHorario = b.tipo === "reserva" || b.tipo === "bloqueio";
  // Sem link, quem usa leitor de tela ouve o nome completo no lugar dos pedaços.
  const soVista = href ? undefined : true;
  const conteudo = (
    <>
      <b aria-hidden={soVista}>{b.titulo || "Bloqueado"}</b>
      {(comHorario || valor) && (
        <span className="pn-detalhe" aria-hidden={soVista}>
          {/* Nesta ordem no HTML, e ao contrário na tela: o que não cabe some do fim para o começo. */}
          {valor && <span>{valor}</span>}
          {comHorario && <span>{horario}</span>}
        </span>
      )}
    </>
  );
  if (!href) {
    return (
      <span className={classe}>
        <span className="so-leitor">{nome}</span>
        {conteudo}
      </span>
    );
  }
  return (
    <a
      id={`b-${b.chave}`}
      className={classe}
      href={href}
      aria-label={nome}
      aria-current={escolhido ? "true" : undefined}
      onClick={aoTocar && ((e) => aoTocar(e, b))}
    >
      {conteudo}
    </a>
  );
}

// As quadras lado a lado, na mesma régua de horas. Um HTML só: no computador cada quadra
// é uma linha; no celular, uma coluna (o CSS vira a direção). Sem estado: a página o
// desenha no servidor, e a AgendaViva, no navegador.
export function QuadroDoDia({ quadras, blocos, periodo, minuto, passou, diaDaSemana, escolhidos, hrefDo, aoTocar }: QuadroProps) {
  const visiveis = blocosDoPeriodo(periodo, blocos, minuto);
  const eixo = eixoDaAgenda(periodo, visiveis, janelaDoPeriodo(periodo, blocos, minuto));
  const total = eixo.ate - eixo.de;
  const parte = (minutos: number) => `${((minutos / total) * 100).toFixed(3)}%`;
  const agora = minuto !== null && minuto >= eixo.de && minuto <= eixo.ate ? minuto : null;

  const linhas = quadras.map((q) => {
    const daQuadra = visiveis.filter((b) => b.quadraId === q.id);
    return { q, daQuadra, corrida: linhaEmSequencia(daQuadra, eixo) };
  });
  // Quando nenhuma linha segue a régua, ela não tem o que medir.
  const semRegua = visiveis.length > 0 && linhas.every((l) => l.corrida || l.daQuadra.length === 0);

  return (
    <>
      <div
        className={juntas("pn-quadro", agora !== null && "pn-quadro-hoje", semRegua && "pn-quadro-sem-regua")}
        style={lugar({
          "--n": quadras.length,
          "--horas": total / 60,
          "--hora-alta": `${alturaDaHora(visiveis, eixo)}px`,
          "--agora": parte((agora ?? eixo.de) - eixo.de),
        })}
        onFocus={mostrarPorInteiro}
      >
        <div className="pn-regua" aria-hidden="true">
          <ol>
            {marcasDaRegua(eixo, minuto).map((m) => (
              <li key={m} style={lugar({ "--de": parte(m - eixo.de) })}>
                {textoMinutos(m)}
              </li>
            ))}
            {agora !== null && <li className="pn-regua-agora">{textoMinutos(agora)}</li>}
          </ol>
        </div>
        {linhas.map(({ q, daQuadra, corrida }) => (
          <section key={q.id} className={corrida ? "pn-linha pn-linha-corrida" : "pn-linha"} data-piso={PISO[q.tipo]} aria-label={q.nome}>
            <div className="pn-quem">
              <span className="pn-mini">
                <MiniaturaDaQuadra tipo={q.tipo} />
              </span>
              <div>
                <h3>
                  <Link href={`/painel/quadras/${q.id}`} prefetch={false} className="pn-nome">
                    {q.nome}
                  </Link>
                </h3>
                {q.esporte && <p className="pn-esporte">{q.esporte}</p>}
                <p className={SELO[q.camera]}>
                  <IconeCamera cortada={q.camera !== "no-ar"} />
                  <span className="pn-so-lido-no-celular">{CAMERA_NA_AGENDA[q.camera]}</span>
                </p>
              </div>
            </div>
            {daQuadra.length === 0 ? (
              <p className="pn-sem-horario">
                {passou ? "Sem reservas" : "Sem horários"} {QUANDO[periodo]}
                {!passou && (
                  <Link href={`/painel/quadras/${q.id}?semana=${diaDaSemana}#horarios`} prefetch={false} aria-label={`Criar horários, ${q.nome}`}>
                    Criar horários
                  </Link>
                )}
              </p>
            ) : (
              <ol className="pn-faixa">
                {daQuadra.map((b) => {
                  const t = trecho(b, eixo, b.tempo === "andamento" ? minuto : null);
                  const escolhido = escolhidos?.has(b.chave) ?? false;
                  return (
                    <li
                      key={b.chave}
                      className={juntas(t.cortado && "pn-cortado", escolhido && "pn-escolhido")}
                      style={lugar({ "--de": parte(t.de - eixo.de), "--tam": parte(t.ate - t.de), "--feito": `${(t.feito * 100).toFixed(1)}%` })}
                    >
                      <BlocoDoQuadro
                        b={b}
                        quadra={q.nome}
                        href={b.tipo === "vago" ? undefined : hrefDo?.(b)}
                        escolhido={escolhido}
                        aoTocar={aoTocar}
                      />
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        ))}
      </div>
      <p className="pn-legenda">
        <span>Toque numa reserva para ver ou cancelar, e nos horários livres para bloquear.</span>
        <span>Riscado: bloqueado por você</span>
      </p>
    </>
  );
}
