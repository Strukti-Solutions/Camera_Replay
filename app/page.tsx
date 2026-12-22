import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { BuscaArenas } from "@/app/componentes/busca-arenas";
import { CabecalhoPublico } from "@/app/componentes/cabecalho-publico";
import { CartaoDaArena } from "@/app/componentes/cartao-arena";
import { CenaDaQuadra } from "@/app/componentes/cena-quadra";
import { MapaArenas, type PontoMapa } from "@/app/componentes/mapa-arenas";
import { valido } from "@/app/componentes/mapa-arenas-calculo";
import { MiniaturaDaQuadra, SeloReplay } from "@/app/componentes/miniatura-quadra";
import { QuadroDeHorarios } from "@/app/componentes/quadro-horarios";
import { sessaoJogadorAtual } from "@/app/jogador/sessao-jogador";
import { cartoesDeArenas, esportesDasArenas, LIMITE_PUBLICO } from "@/app/lib/arenas-publicas";
import { poolCompartilhado } from "@/app/lib/pool";
import { quadrasDoQuadro } from "@/app/lib/quadro-publico";
import {
  hrefHome, lerEsporte, parametrosDaHome, termoDaBusca, textoAPartirDe, textoPino, type FiltrosDaHome,
} from "./escolha-arena";
import {
  diasDoQuadro, eixoDoQuadro, janelaDoQuadro, lerDia, lerPeriodo, lerReplay, linhasDoQuadro, livresPorPeriodo, PERIODOS,
  periodoPadrao, TEXTO_PERIODO, tipoDeQuadra,
} from "./quadro-home";
import "./home.css";

// Horários e status das arenas mudam a qualquer hora: nada de cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Encontre uma quadra",
  description: "Veja os horários livres das quadras e reserve. Nas quadras com Replay, um toque no botão salva o lance.",
};

// A abertura é escura nos dois temas: a barra do navegador acompanha.
export const viewport: Viewport = { themeColor: "#08121d" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const livres = (n: number) => `${n} ${n === 1 ? "livre" : "livres"}`;

// Porta de entrada pública: o jogador vê os horários livres e reserva. Só dados
// de vitrine das arenas ativas. Dia, período, esporte, replay e busca são da URL
// (links e formulário GET), então funcionam sem JavaScript; a animação, as
// sugestões, o mapa e a barra de reserva são extras.
export default async function Home({ searchParams }: Props) {
  const params = await searchParams;
  const agora = new Date();
  const busca = termoDaBusca(params.busca);
  const replay = lerReplay(params.replay);
  // Texto fixo: só o valor exato do redirecionamento liga o aviso, nada é refletido.
  const contaApagada = params.ok === "conta-apagada";
  const sessao = await sessaoJogadorAtual();
  const db = poolCompartilhado();
  const esportes = await esportesDasArenas(db);
  const esporte = lerEsporte(params.esporte, esportes);
  const filtro = { busca, esporte: esporte ?? undefined };
  const [todas, arenas] = await Promise.all([
    quadrasDoQuadro(db, { ...filtro, ...janelaDoQuadro(agora) }),
    cartoesDeArenas(db, filtro),
  ]);
  const temReplay = replay || todas.some((q) => q.replay);
  const quadras = replay ? todas.filter((q) => q.replay) : todas;

  const dias = diasDoQuadro(quadras, agora);
  // Sem dia na URL: o primeiro com horário livre.
  const dia = dias.find((d) => d.valor === lerDia(params.dia, agora)) ?? dias.find((d) => d.livres > 0) ?? dias[0];
  const porPeriodo = livresPorPeriodo(quadras, dia.valor, agora);
  const periodo = lerPeriodo(params.periodo) ?? periodoPadrao(porPeriodo);
  const linhas = linhasDoQuadro(quadras, dia.valor, periodo, agora);
  const eixo = eixoDoQuadro(linhas);
  const noQuadro = new Set(linhas.map((l) => l.arena.slug));
  // Quem não tem horário neste dia e período continua à mostra, em cartão.
  const outras = replay ? [] : arenas.filter((a) => !noQuadro.has(a.slug));

  // Só o que a pessoa escolheu vai para os links: o padrão continua sendo padrão.
  const escolhido: FiltrosDaHome = {
    busca, esporte, replay, dia: lerDia(params.dia, agora), periodo: lerPeriodo(params.periodo),
  };
  const href = (muda: FiltrosDaHome) => hrefHome({ ...escolhido, ...muda });
  const { busca: _busca, ...ocultos } = parametrosDaHome(escolhido);

  // Só pontos com coordenada válida: sem nenhum, o botão do mapa nem aparece.
  // "Só com replay" vale para o mapa também.
  const comReplay = new Set(quadras.map((q) => q.arena.slug));
  const pontos: PontoMapa[] = arenas.flatMap((a) =>
    a.latitude === null || a.longitude === null || (replay && !comReplay.has(a.slug))
      ? []
      : [
          {
            nome: a.nome,
            slug: a.slug,
            latitude: a.latitude,
            longitude: a.longitude,
            pino: textoPino(a),
            local: a.bairro ?? a.cidade,
            preco: textoAPartirDe(a),
            foto: a.fotos[0] ?? null,
          },
        ],
  ).filter(valido);

  return (
    <div className="home">
      <div className="home-abertura">
        <CenaDaQuadra tipo={tipoDeQuadra(esporte ?? "")} />
        <CabecalhoPublico sessao={sessao} sobre />
        <div className="miolo-largo home-texto">
          <h1>Aperte o botão e leve o lance</h1>
          <p>
            Nas quadras com Replay, as câmeras gravam o jogo. Um toque no botão salva os últimos 30 segundos na sua reserva.
          </p>
        </div>
      </div>

      <main className="miolo-largo home-miolo">
        <section className="home-painel" aria-labelledby="home-quando">
          {contaApagada && (
            <p className="ok-form" role="status">
              Conta apagada.
            </p>
          )}
          <div className="home-painel-cabeca">
            <h2 id="home-quando">Quando você joga?</h2>
            <BuscaArenas key={busca} busca={busca} filtros={ocultos} />
          </div>
          {busca && (
            <p className="home-busca-feita">
              Mostrando resultados de “{busca}”.{" "}
              <Link href={href({ busca: "" })} scroll={false}>
                Limpar busca
              </Link>
            </p>
          )}

          <nav aria-label="Dia">
            <ul className="home-dias">
              {dias.map((d) => (
                <li key={d.valor}>
                  <Link
                    href={href({ dia: d.valor })}
                    scroll={false}
                    prefetch={false}
                    aria-current={d.valor === dia.valor ? "true" : undefined}
                    aria-label={`${d.nome}, ${d.numero}: ${livres(d.livres)}`}
                  >
                    <span>{d.nome}</span>
                    <b>{d.numero}</b>
                    <span>{livres(d.livres)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="home-filtros">
            <nav aria-label="Filtros">
              <ul className="home-chips">
                <li>
                  <Link href={href({ esporte: null })} scroll={false} prefetch={false} aria-current={esporte === null ? "true" : undefined}>
                    Todos
                  </Link>
                </li>
                {esportes.map((e) => (
                  <li key={e}>
                    <Link
                      href={href({ esporte: e })}
                      scroll={false}
                      prefetch={false}
                      className="home-chip-esporte"
                      aria-current={esporte === e ? "true" : undefined}
                    >
                      <MiniaturaDaQuadra tipo={tipoDeQuadra(e)} />
                      {e}
                    </Link>
                  </li>
                ))}
                {temReplay && (
                  <li className="home-chip-replay">
                    <Link href={href({ replay: !replay })} scroll={false} prefetch={false} aria-current={replay ? "true" : undefined}>
                      <SeloReplay>Só com replay</SeloReplay>
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
            <MapaArenas pontos={pontos} />
          </div>
        </section>

        <section className="home-quadro" aria-labelledby="home-horarios">
          <div className="home-quadro-cabeca">
            <h2 id="home-horarios">{dia.extenso}</h2>
            <nav aria-label="Período do dia">
              <ul className="home-periodos">
                {PERIODOS.map((p) => (
                  <li key={p}>
                    <Link
                      href={href({ dia: dia.valor, periodo: p })}
                      scroll={false}
                      prefetch={false}
                      aria-current={p === periodo ? "true" : undefined}
                    >
                      {TEXTO_PERIODO[p]} <span>({livres(porPeriodo[p])})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          {eixo ? (
            <QuadroDeHorarios
              key={`${dia.valor} ${periodo} ${hrefHome({ busca, esporte, replay })}`}
              linhas={linhas}
              eixo={eixo}
              dia={dia.valor}
              diaExtenso={dia.extenso}
            />
          ) : (
            <p className="home-vazio">
              {quadras.length > 0
                ? "Nenhum horário neste período. Tente outro período ou outro dia."
                : replay
                  ? "Nenhuma quadra com replay nesses filtros. Desligue “Só com replay” para ver as outras."
                  : arenas.length > 0
                    ? "Estas arenas ainda não abriram horários para reserva."
                    : "Nenhuma quadra com esses filtros. Tente outro bairro ou esporte."}
            </p>
          )}
        </section>

        {arenas.length === LIMITE_PUBLICO && (
          <p className="home-limite">Mostrando as {LIMITE_PUBLICO} primeiras arenas. Use a busca para achar outras.</p>
        )}

        {outras.length > 0 && (
          <section className="home-outras" aria-labelledby="home-outras">
            <h2 id="home-outras">{linhas.length > 0 ? "Outras arenas, sem horário neste período" : "Arenas"}</h2>
            <ul className="hm-lista">
              {outras.map((a) => (
                <CartaoDaArena key={a.slug} arena={a} />
              ))}
            </ul>
          </section>
        )}

        <section className="home-passos" aria-labelledby="home-passos">
          <h2 id="home-passos">Como o lance chega até você</h2>
          <ol>
            <li>
              <h3>Reserve e jogue</h3>
              <p>Nas quadras com Replay, as câmeras gravam durante o seu horário.</p>
            </li>
            <li>
              <h3>Aperte o botão na beira da quadra</h3>
              <p>
                Ele guarda os <em>30 segundos</em> que acabaram de passar.
              </p>
            </li>
            <li>
              <h3>Assista em Minhas reservas</h3>
              <p>
                Baixe o vídeo do lance. Ele fica por até <em>3 dias</em>.
              </p>
            </li>
          </ol>
        </section>
      </main>
    </div>
  );
}
