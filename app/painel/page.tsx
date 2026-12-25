import type { Metadata } from "next";
import Link from "next/link";
import { diaDaSemana, hojeLocal } from "@/app/lib/disponibilidade";
import { horariosDaArena } from "@/app/lib/horarios-quadra";
import { listarQuadras } from "@/app/lib/painel";
import { poolCompartilhado } from "@/app/lib/pool";
import { agendaDaArena, BUSCA_POR_PAGINA, buscarNaAgenda, resumoDoMes } from "@/app/lib/reservas";
import { tipoDeQuadra } from "@/app/quadro-home";
import { Abertura } from "./abertura";
import { AgendaViva } from "./agenda/agenda-viva";
import { achadas, paginaDaBusca } from "./agenda/busca";
import { diasDaFaixa, mesesDasContagens } from "./agenda/dias";
import { lerEscolha } from "./agenda/escolha";
import { CabecaDoDia, FiltrosDaAgenda } from "./agenda/filtros";
import {
  blocosDoDia, blocosDoPeriodo, canceladasDoDia, emOrdemDeNome, minutoDeAgora, periodoMostrado, reservasPorPeriodo, resumoDoQuadro,
  tituloDaAgenda,
} from "./agenda/quadro";
import { RecarregaAoVoltar } from "./agenda/recarrega";
import { ResultadoDaBusca } from "./agenda/resultado";
import { lerPedido, linksDaAgenda, textoDoAviso, type Params } from "./agenda/url";
import { camerasDaAbertura, estadoDaCamera } from "./cameras";
import { CenaParada } from "./cena-parada";
import { IconeCamera } from "./icones";
import { exigirSessao } from "./sessao-atual";
import { diaNaBarra, mesEmTexto, textoValor } from "./textos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agenda",
  robots: { index: false, follow: false },
};

export default async function PaginaAgenda({ searchParams }: { searchParams: Promise<Params> }) {
  // Tudo sai do arenaId da sessão; o filtro só vale para quadra desta arena.
  const { arenaId } = await exigirSessao();
  const db = poolCompartilhado();
  const agora = new Date();
  const [cadastradas, horarios] = await Promise.all([listarQuadras(db, arenaId), horariosDaArena(db, arenaId)]);

  if (cadastradas.length === 0) {
    return (
      <main className="pn-tela">
        <Abertura titulo="Nenhuma quadra cadastrada">
          <p className="pn-abertura-linha">A Strukti cadastra as quadras da sua arena.</p>
        </Abertura>
      </main>
    );
  }

  const quadras = emOrdemDeNome(cadastradas).map((q) => ({ ...q, tipo: tipoDeQuadra(q.esporte || q.nome) }));
  const pedido = lerPedido(await searchParams, quadras, agora);
  const { dia, busca } = pedido;
  const hoje = hojeLocal(agora);
  const links = linksDaAgenda(pedido, hoje);
  const [itens, achado, ...resumos] = await Promise.all([
    agendaDaArena(db, arenaId, agora, { de: dia, ate: dia }),
    busca === null ? null : paginaDaBusca((n) => buscarNaAgenda(db, arenaId, busca, n, agora, pedido.quadra), pedido.pagina, BUSCA_POR_PAGINA),
    ...mesesDasContagens(agora, pedido.mes).map((mes) => resumoDoMes(db, arenaId, pedido.quadra, mes, agora)),
  ]);
  const { semana, aReceberCentavos } = resumos[0]; // o mês atual é sempre o primeiro
  const porDia = new Map(resumos.flatMap((r) => [...r.porDia]));

  // Com uma quadra filtrada, só ela entra em tudo o que a tela mostra.
  const mostradas = pedido.quadra === null ? quadras : quadras.filter((q) => q.id === pedido.quadra);
  const daTela = itens.filter((i) => mostradas.some((q) => q.id === i.quadraId));
  const blocos = blocosDoDia(daTela, mostradas.map((q) => ({ id: q.id, nome: q.nome, horarios: horarios.get(q.id) ?? [] })), dia, agora);
  const minuto = minutoDeAgora(dia, agora);
  const periodo = periodoMostrado(pedido, blocos, minuto);
  const contagens = reservasPorPeriodo(blocos);
  const passou = dia < hoje;
  const canceladas = canceladasDoDia(daTela);
  const cameras = camerasDaAbertura(mostradas);

  return (
    <main className="pn-tela">
      <Abertura
        titulo={tituloDaAgenda(contagens.manha + contagens.tarde + contagens.noite, dia, agora)}
        cena={
          <CenaParada tipo={mostradas[0].tipo}>
            {cameras.parada && (
              <Link href={cameras.parada.href} prefetch={false} className="pn-aviso pn-aviso-parada">
                <IconeCamera cortada />
                {cameras.parada.texto}
              </Link>
            )}
            {cameras.noAr && (
              <Link href="/painel/quadras" prefetch={false} className="pn-aviso pn-aviso-no-ar">
                <IconeCamera />
                {cameras.noAr}
              </Link>
            )}
          </CenaParada>
        }
      >
        <p className="pn-abertura-linha">
          <span>
            <b>{semana}</b> nesta semana
          </span>
          <span>
            <b>{textoValor(aReceberCentavos)}</b> <span className="pn-so-lido-no-celular">em reservas </span>até o fim de {mesEmTexto(hoje)}
          </span>
        </p>
        {/* Em tela estreita, só o que precisa de atenção aparece, e embaixo dos números. */}
        {cameras.parada && (
          <Link href={cameras.parada.href} prefetch={false} className="pn-abertura-aviso">
            <IconeCamera cortada />
            {cameras.parada.texto}
          </Link>
        )}
      </Abertura>
      <div className="miolo-largo pn-corpo pn-agenda">
        <FiltrosDaAgenda pedido={pedido} links={links} agora={agora} porDia={porDia} quadras={quadras} />
        {busca !== null && achado !== null ? (
          <>
            <ResultadoDaBusca
              termo={busca}
              achadas={achadas(achado.itens, pedido.quadra, agora)}
              total={achado.total}
              pagina={achado.pagina}
              paginas={achado.paginas}
              quadras={quadras}
              links={links}
            />
            <RecarregaAoVoltar />
          </>
        ) : (
          <AgendaViva
            dados={{
              quadras: mostradas.map((q) => ({ id: q.id, nome: q.nome, esporte: q.esporte, tipo: q.tipo, camera: estadoDaCamera(q) })),
              blocos,
              periodo,
              minuto,
              passou,
              diaDaSemana: diaDaSemana(dia),
              dia,
              volta: links.volta,
              quando: diaNaBarra(dia, agora),
              inicial: lerEscolha(pedido, blocos),
              aviso: textoDoAviso(pedido.aviso),
            }}
            cabeca={
              <CabecaDoDia
                dia={dia}
                hoje={dia === hoje}
                resumo={resumoDoQuadro(periodo, blocosDoPeriodo(periodo, blocos, minuto), passou)}
                periodo={periodo}
                contagens={contagens}
                naFaixa={pedido.mes === null && diasDaFaixa(agora, porDia, dia).some((d) => d.escolhido)}
                links={links}
              />
            }
          >
            {canceladas.length > 0 && (
              <section className="pn-canceladas" aria-labelledby="canceladas-titulo">
                <h2 id="canceladas-titulo">{dia === hoje ? "Canceladas hoje" : "Canceladas neste dia"}</h2>
                <ul>
                  {canceladas.map((c) => (
                    <li key={c.id}>
                      <b>{c.jogador}</b>
                      <span>{c.onde}</span>
                      <span>{c.motivo}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </AgendaViva>
        )}
      </div>
    </main>
  );
}
