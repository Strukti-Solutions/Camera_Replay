import type { Metadata } from "next";
import { sairAction } from "@/app/entrar/actions";
import { dadosArenaDono } from "@/app/lib/arena-dono";
import { slugDaArena } from "@/app/lib/arena-slug";
import { FOTOS_MAX_ARENA, listarFotos } from "@/app/lib/fotos";
import { poolCompartilhado } from "@/app/lib/pool";
import { lerConfigR2 } from "@/app/lib/r2";
import { Abertura } from "../abertura";
import { GaleriaDoDono } from "../fotos/galeria";
import { exigirSessao } from "../sessao-atual";
import { FormularioArena } from "./formulario";
import { MapinhaArena } from "./mapinha";
import { QrDaArena } from "./qr";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Arena",
  robots: { index: false, follow: false },
};

export default async function PaginaArena() {
  const sessao = await exigirSessao();
  const db = poolCompartilhado();
  const [dados, fotos, slug] = await Promise.all([
    dadosArenaDono(db, sessao.arenaId),
    listarFotos(db, sessao.arenaId, null),
    slugDaArena(db, sessao.arenaId),
  ]);
  return (
    <main className="pn-tela">
      <Abertura titulo={sessao.arenaNome}>
        <p className="pn-abertura-linha">É assim que os jogadores encontram a arena no mapa e na busca.</p>
      </Abertura>
      <div className="miolo-largo pn-corpo">
        <section className="pn-painel pn-arena nao-imprimir" aria-labelledby="titulo-dados">
          <h2 id="titulo-dados" className="so-leitor">
            Nome e endereço
          </h2>
          {!dados && <p role="alert">Arena não encontrada.</p>}
          {dados && <FormularioArena nome={dados.nome} endereco={dados.endereco} />}
          {dados?.coordenadas && (
            <div className="pn-mapa">
              <MapinhaArena latitude={dados.coordenadas.latitude} longitude={dados.coordenadas.longitude} nome={dados.nome} />
              <p>É aqui que a arena aparece para os jogadores.</p>
            </div>
          )}
          {dados && !dados.coordenadas && <p className="pn-mapa-vazio">Salve o endereço para a arena aparecer no mapa.</p>}
        </section>
        <div className="pn-duas">
          <QrDaArena arena={sessao.arenaNome} slug={slug} />
          <div className="nao-imprimir">
            <GaleriaDoDono quadraId={null} fotos={fotos} max={FOTOS_MAX_ARENA} armazenamento={lerConfigR2() !== null} rotulo="da arena" />
          </div>
        </div>
        {/* No celular o topo não tem "Sair". */}
        <form action={sairAction} className="pn-sair nao-imprimir">
          <button type="submit" className="botao">
            Sair da conta
          </button>
        </form>
      </div>
    </main>
  );
}
