import type { Metadata } from "next";
import Link from "next/link";
import { listarQuadras } from "@/app/lib/painel";
import { poolCompartilhado } from "@/app/lib/pool";
import { tipoDeQuadra } from "@/app/quadro-home";
import { Abertura } from "../abertura";
import { emOrdemDeNome } from "../agenda/quadro";
import { estadoDaCamera, type EstadoCamera } from "../cameras";
import { exigirSessao } from "../sessao-atual";
import { PlantaDaQuadra } from "./planta";
import { botaoEmQuadras, cameraEmQuadras, linhaDaQuadra, precoInteiro, quebraNaVirgula, tituloDasQuadras } from "./textos";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quadras",
  robots: { index: false, follow: false },
};

const COR: Partial<Record<EstadoCamera, string>> = { "no-ar": "pn-selo-no-ar", "sem-sinal": "pn-selo-sem-sinal" };

export default async function PaginaQuadras() {
  // A página confere a sessão por conta própria: o layout não roda de novo
  // em toda navegação do cliente.
  const { arenaId } = await exigirSessao();
  const agora = new Date();
  const quadras = emOrdemDeNome(await listarQuadras(poolCompartilhado(), arenaId));
  const { titulo, linha } = tituloDasQuadras(quadras, agora);

  return (
    <main className="pn-tela">
      <Abertura titulo={quebraNaVirgula(titulo)}>
        <p className="pn-abertura-linha">{linha}</p>
      </Abertura>
      {quadras.length > 0 && (
        <div className="miolo-largo pn-corpo">
          <section className="pn-painel pn-planta" aria-label="Quadras da arena">
            {quadras.map((q) => {
              const estado = estadoDaCamera(q);
              return (
                <article key={q.id} className="pn-planta-quadra">
                  <PlantaDaQuadra tipo={tipoDeQuadra(q.esporte || q.nome)} estado={estado} />
                  <h2>
                    <Link href={`/painel/quadras/${q.id}`} prefetch={false} className="pn-nome">
                      {q.nome}
                    </Link>
                  </h2>
                  <ul className="pn-planta-dados">
                    <li>
                      {precoInteiro(linhaDaQuadra(q))}
                      {q.aPartirDe === null && (
                        <Link
                          href={`/painel/quadras/${q.id}#horarios`}
                          prefetch={false}
                          className="pn-criar"
                          aria-label={`Criar horários, ${q.nome}`}
                        >
                          Criar horários
                        </Link>
                      )}
                    </li>
                    <li className={COR[estado]}>{cameraEmQuadras(q, agora)}</li>
                    <li>{botaoEmQuadras(q)}</li>
                  </ul>
                </article>
              );
            })}
          </section>
          <p className="pn-nota">
            Abra uma quadra para mudar horários, preços e fotos. Para instalar ou trocar câmera e botão, fale com a Strukti.
          </p>
        </div>
      )}
    </main>
  );
}
