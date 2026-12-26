import type { ReactNode } from "react";
import Link from "next/link";
import { diaPorExtenso } from "@/app/a/[slug]/apresentacao";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { MiniaturaDaQuadra } from "@/app/componentes/miniatura-quadra";
import { diaDaSemana, hojeLocal } from "@/app/lib/disponibilidade";
import { IconeCalendario, IconeLupa, IconeSeta } from "../icones";
import { comMaiuscula, mesEmTexto, plural } from "../textos";
import { Toque } from "../toque";
import { calendarioDoDono, diasDaFaixa, mesVizinho, NOME_CURTO, type DiaDoDono } from "./dias";
import { Faixa } from "./faixa";
import { NOME_PERIODO, type PeriodoAgenda, type PeriodoDoDia } from "./quadro";
import type { LinksDaAgenda, PedidoAgenda } from "./url";

// Dia, mês, quadra, busca e período: só links e um formulário GET, desenhados no
// servidor. Tudo funciona sem JavaScript; com ele, a tela não pula para o topo.

// Muda a tela sem sair do lugar (a não ser que `rolar`), e acusa o toque enquanto ela não chega.
export function Ir({
  href, atual = false, rotulo, rolar = false, className, children,
}: { href: string; atual?: boolean; rotulo?: string; rolar?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={href} scroll={rolar} prefetch={false} className={className} aria-label={rotulo} aria-current={atual ? "true" : undefined}>
      {children}
      <Toque />
    </Link>
  );
}

type Contagens = Map<string, number>;

function DezDias({ dia, links, agora, porDia }: { dia: string; links: LinksDaAgenda; agora: Date; porDia: Contagens }) {
  return (
    <nav aria-label="Dia">
      <Faixa como="ol" className="pn-dias">
        {diasDaFaixa(agora, porDia, dia).map((d) => (
          <li key={d.dia}>
            <Ir href={links.dia(d.dia)} atual={d.escolhido} rotulo={`${d.nome}, ${d.numero}: ${d.conta}`}>
              <span>{d.nome}</span>
              <b>{d.numero}</b>
              <span>{d.conta}</span>
            </Ir>
          </li>
        ))}
        <li className="pn-dias-mes">
          <Ir href={links.mes(dia.slice(0, 7))} rotulo="Mês: ver o calendário">
            <IconeCalendario />
            Mês
          </Ir>
        </li>
      </Faixa>
    </nav>
  );
}

// O mês ou a página ao lado. Sem `href` acabou: fica só o desenho, apagado.
export function Seta({
  para, href, rotulo, rolar,
}: { para: "antes" | "depois"; href: string | null; rotulo: string; rolar?: boolean }) {
  const icone = <IconeSeta para={para} />;
  if (href === null) return <span className="pn-seta pn-seta-apagada">{icone}</span>;
  return (
    <Ir href={href} className="pn-seta" rotulo={rotulo} rolar={rolar}>
      {icone}
    </Ir>
  );
}

function DiaDoMes({ d, hoje, links }: { d: DiaDoDono; hoje: string; links: LinksDaAgenda }) {
  if (!d.naFaixa) {
    return (
      <span className="pn-mes-fora">
        <b>{d.numero}</b>
      </span>
    );
  }
  const reservas = plural(d.n, "reserva", "reservas");
  const classe = d.hoje ? "pn-mes-hoje" : d.dia < hoje ? "pn-mes-passou" : undefined;
  return (
    <Ir href={links.dia(d.dia)} atual={d.escolhido} className={classe} rotulo={`${d.hoje ? "Hoje, " : ""}${diaPorExtenso(d.dia)}, ${reservas}`}>
      <b>{d.numero}</b>
      {d.n > 0 && (
        <span>
          {d.n} <span className="pn-so-largo">{d.n === 1 ? "reserva" : "reservas"}</span>
        </span>
      )}
    </Ir>
  );
}

function MesInteiro({
  dia, mes, links, agora, porDia,
}: { dia: string; mes: string; links: LinksDaAgenda; agora: Date; porDia: Contagens }) {
  const dias = calendarioDoDono(mes, porDia, dia, agora).flat().filter((d) => d.doMes);
  const aoLado = (passo: -1 | 1) => {
    const vizinho = mesVizinho(mes, passo, agora);
    return vizinho && links.mes(vizinho);
  };
  return (
    <nav aria-label="Dia">
      <div className="pn-mes-cabeca">
        <h2>
          {comMaiuscula(mesEmTexto(mes))} de {mes.slice(0, 4)}
        </h2>
        <Seta para="antes" rotulo="Mês anterior" href={aoLado(-1)} />
        <Seta para="depois" rotulo="Próximo mês" href={aoLado(1)} />
      </div>
      <p className="pn-mes-nomes" aria-hidden="true">
        {NOME_CURTO.map((nome) => (
          <span key={nome}>{nome}</span>
        ))}
      </p>
      <ol className="pn-mes">
        {dias.map((d, i) => (
          <li key={d.dia} style={i === 0 ? { gridColumnStart: diaDaSemana(d.dia) + 1 } : undefined}>
            <DiaDoMes d={d} hoje={hojeLocal(agora)} links={links} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

function BuscaPorJogador({ pedido, hoje, aberta }: { pedido: PedidoAgenda; hoje: string; aberta: boolean }) {
  // O que a tela já tem de escolhido continua valendo no resultado.
  const ocultos = {
    dia: pedido.dia === hoje ? null : pedido.dia,
    periodo: pedido.periodo,
    quadra: pedido.quadra,
    ver: pedido.mes === null ? null : "mes",
    mes: pedido.mes,
  };
  return (
    <form key={pedido.busca ?? ""} action="/painel" role="search" className={aberta ? "pn-busca pn-busca-aberta" : "pn-busca"}>
      {Object.entries(ocultos).map(([nome, valor]) => valor !== null && <input key={nome} type="hidden" name={nome} value={valor} />)}
      <label htmlFor="busca-jogador" className="so-leitor">
        Nome do jogador
      </label>
      <input
        id="busca-jogador" name="busca" type="search" maxLength={60} autoComplete="off" enterKeyHint="search"
        placeholder="Buscar jogador" defaultValue={pedido.busca ?? ""}
      />
      <button type="submit" aria-label="Buscar">
        <IconeLupa />
      </button>
    </form>
  );
}

export function FiltrosDaAgenda({
  pedido, links, agora, porDia, quadras,
}: {
  pedido: PedidoAgenda;
  links: LinksDaAgenda;
  agora: Date;
  porDia: Contagens;
  quadras: { id: string; nome: string; tipo: TipoDeQuadra }[];
}) {
  const { dia, mes, quadra } = pedido;
  const variasQuadras = quadras.length > 1;
  return (
    <div className="pn-painel">
      {mes === null ? (
        <DezDias dia={dia} links={links} agora={agora} porDia={porDia} />
      ) : (
        <MesInteiro dia={dia} mes={mes} links={links} agora={agora} porDia={porDia} />
      )}
      <div className="pn-filtros">
        {variasQuadras && (
          <nav aria-label="Quadra">
            <Faixa como="ul" className="pn-chips">
              <li>
                <Ir href={links.quadra(null)} atual={quadra === null}>
                  Todas as quadras
                </Ir>
              </li>
              {quadras.map((q) => (
                <li key={q.id}>
                  {/* Tocar na que está acesa volta para todas. */}
                  <Ir href={links.quadra(q.id === quadra ? null : q.id)} atual={q.id === quadra} className="pn-chip-quadra">
                    <span className="pn-mini">
                      <MiniaturaDaQuadra tipo={q.tipo} />
                    </span>
                    <span className="pn-chip-nome">{q.nome}</span>
                  </Ir>
                </li>
              ))}
              {/* Âncora comum, e não Link: o Link do Next não atualiza o :target, que abre o campo. */}
              <li className="pn-chips-lupa">
                <a href="#busca-jogador" aria-label="Buscar jogador">
                  <IconeLupa />
                </a>
              </li>
            </Faixa>
          </nav>
        )}
        <BuscaPorJogador pedido={pedido} hoje={hojeLocal(agora)} aberta={pedido.busca !== null || !variasQuadras} />
        <Ir href={links.mes(mes === null ? dia.slice(0, 7) : null)} className={mes === null ? "botao pn-ver-mes" : "botao pn-ver-dias"}>
          {mes === null ? "Ver o mês" : "Ver 10 dias"}
        </Ir>
      </div>
    </div>
  );
}

const DO_DIA: PeriodoDoDia[] = ["manha", "tarde", "noite"];

// O dia, o resumo e os períodos. `naFaixa`: o dia já está aceso nos 10 dias, e no
// celular o título fica só para leitor de tela.
export function CabecaDoDia({
  dia, hoje, resumo, periodo, contagens, naFaixa, links,
}: {
  dia: string;
  hoje: boolean;
  resumo: string;
  periodo: PeriodoAgenda;
  contagens: Record<PeriodoDoDia, number>;
  naFaixa: boolean;
  links: LinksDaAgenda;
}) {
  return (
    <div className="pn-cabeca">
      <div className={naFaixa ? "pn-so-lido-no-celular" : undefined}>
        <h2 id="dia-titulo">{diaPorExtenso(dia)}</h2>
        <p aria-live="polite">{resumo}</p>
      </div>
      <nav aria-label="Parte do dia">
        <ul className="pn-periodos">
          {hoje && (
            <li>
              <Ir href={links.periodo("agora")} atual={periodo === "agora"}>
                {NOME_PERIODO.agora}
              </Ir>
            </li>
          )}
          {DO_DIA.map((p) => (
            <li key={p}>
              <Ir href={links.periodo(p)} atual={periodo === p}>
                {NOME_PERIODO[p]} <span>({contagens[p]})</span>
              </Ir>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
