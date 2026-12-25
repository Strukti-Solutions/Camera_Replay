import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { MiniaturaDaQuadra } from "@/app/componentes/miniatura-quadra";
import { buscaCurta, contagemDaBusca, type Achada } from "./busca";
import { Ir, Seta } from "./filtros";
import type { LinksDaAgenda } from "./url";

// A busca por jogador, no lugar do quadro: dias e quadras continuam em cima.
export function ResultadoDaBusca({
  termo, achadas, total, pagina, paginas, quadras, links,
}: {
  termo: string;
  achadas: Achada[];
  total: number;
  pagina: number;
  paginas: number;
  quadras: { id: string; tipo: TipoDeQuadra }[];
  links: LinksDaAgenda;
}) {
  // Outra página começa pelo título, e não pelo fim da lista, onde ficam as setas.
  const paginaAoLado = (n: number) => (n < 1 || n > paginas ? null : `${links.pagina(n)}#busca-titulo`);
  return (
    <section className="pn-quadro-area" aria-labelledby="busca-titulo">
      <div className="pn-cabeca">
        <div>
          <h2 id="busca-titulo">Reservas de “{termo}”</h2>
          <p role="status">{buscaCurta(termo) ? "Digite pelo menos 2 letras do nome." : contagemDaBusca(total)}</p>
        </div>
        <Ir href={links.semBusca} className="botao">
          Voltar para a agenda
        </Ir>
      </div>
      {achadas.length > 0 && (
        <ul className="pn-achadas">
          {achadas.map((a) => (
            <li key={a.id}>
              <span className="pn-mini">
                <MiniaturaDaQuadra tipo={quadras.find((q) => q.id === a.quadraId)?.tipo ?? "society"} />
              </span>
              <b>{a.jogador}</b>
              <span>{a.onde}</span>
              <span className="pn-achada-situacao">{a.situacao}</span>
              {a.href && (
                // A âncora só faz falta sem JavaScript: com ele, a Agenda já mostra o bloco escolhido.
                <Ir href={`${a.href}#b-${a.id}`} className="botao" rotulo={`Ver no dia: ${a.jogador}, ${a.onde}`}>
                  Ver no dia
                </Ir>
              )}
            </li>
          ))}
        </ul>
      )}
      {paginas > 1 && (
        <nav className="pn-paginas" aria-label="Páginas da busca">
          <Seta para="antes" rotulo="Página anterior" href={paginaAoLado(pagina - 1)} rolar />
          <span role="status">
            Página {pagina} de {paginas}
          </span>
          <Seta para="depois" rotulo="Próxima página" href={paginaAoLado(pagina + 1)} rolar />
        </nav>
      )}
    </section>
  );
}
