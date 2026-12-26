import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkVoltar } from "@/app/componentes/voltar";
import type { LeitorR2 } from "@/app/lib/clipes";
import { diaDaSemana, hojeLocal } from "@/app/lib/disponibilidade";
import { FOTOS_MAX_QUADRA, listarFotos } from "@/app/lib/fotos";
import { listarHorarios, reservasFuturasPorHorario } from "@/app/lib/horarios-quadra";
import { clipesDoPainel, detalheQuadra } from "@/app/lib/painel";
import { poolCompartilhado } from "@/app/lib/pool";
import { criarR2, lerConfigR2 } from "@/app/lib/r2";
import type { Params } from "@/app/painel/agenda/url";
import { GaleriaDoDono } from "@/app/painel/fotos/galeria";
import { IconeSeta } from "@/app/painel/icones";
import { exigirSessao } from "@/app/painel/sessao-atual";
import { momento } from "@/app/painel/textos";
import { tipoDeQuadra } from "@/app/quadro-home";
import { AberturaDaQuadra } from "./abertura-da-quadra";
import { HorariosDaQuadra } from "./horarios";
import { textosDoLance } from "./lance";
import { LancesDaQuadra } from "./lances";
import { FormularioQuadra } from "./precos";
import { lerSemana } from "./semana";

// URLs assinadas valem 15 min e o status da câmera muda a cada minuto.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quadra",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Params> };

// Sem R2 configurado o painel funciona, só sem player (URL vazia = sem vídeo).
const semR2: LeitorR2 = { urlLeitura: async () => "" };

export default async function PaginaQuadra({ params, searchParams }: Props) {
  // A página confere a sessão por conta própria; o id da URL só vale se a
  // quadra for da arena da sessão (senão, 404 igual a id inexistente).
  const sessao = await exigirSessao();
  const { id } = await params;
  const db = poolCompartilhado();
  const quadra = await detalheQuadra(db, sessao.arenaId, id);
  if (!quadra) notFound();

  const config = lerConfigR2();
  const clipes = await clipesDoPainel(db, config ? criarR2(config) : semR2, sessao.arenaId, quadra.id);
  const agora = new Date();
  const horarios = await listarHorarios(db, sessao.arenaId, quadra.id);
  const reservasFuturas = await reservasFuturasPorHorario(db, sessao.arenaId, quadra.id, agora);
  const fotos = await listarFotos(db, sessao.arenaId, quadra.id);
  const { semana } = await searchParams;
  const { camera } = quadra;
  const tipo = tipoDeQuadra(quadra.esporte || quadra.nome);
  const data = (d: Date) => momento(d, agora).replace(/^em /, ""); // o rótulo já diz "em"

  return (
    <main className="pn-tela">
      <AberturaDaQuadra
        quadra={quadra}
        tipo={tipo}
        horarios={horarios}
        agora={agora}
        voltar={<LinkVoltar href="/painel/quadras" texto="Quadras" />}
      />
      <div className="miolo-largo pn-corpo pn-quadra">
        <HorariosDaQuadra
          quadraId={quadra.id}
          nome={quadra.nome}
          tipo={tipo}
          horarios={horarios}
          reservasFuturas={reservasFuturas}
          diaInicial={lerSemana(semana, diaDaSemana(hojeLocal(agora)))}
        >
          <div className="pn-duas">
            <GaleriaDoDono quadraId={quadra.id} fotos={fotos} max={FOTOS_MAX_QUADRA} armazenamento={config !== null} rotulo="da quadra" />
            <FormularioQuadra quadraId={quadra.id} nome={quadra.nome} esporte={quadra.esporte} />
          </div>
          <LancesDaQuadra
            quadraId={quadra.id}
            lances={clipes.map((c) => ({ id: c.id, status: c.status, url: c.url, capa: c.capa, ...textosDoLance(c, agora) }))}
            armazenamento={config !== null}
          />
          <details className="pn-equipamento">
            <summary>
              <h2>Dados do equipamento</h2>
              <IconeSeta para="depois" />
            </summary>
            <div className="pn-equipamento-partes">
              <div>
                <h3>Câmera</h3>
                {camera ? (
                  <dl>
                    <div>
                      <dt>Nome</dt>
                      <dd>{camera.nome}</dd>
                    </div>
                    <div>
                      <dt>SN</dt>
                      <dd className="mono">{camera.sn}</dd>
                    </div>
                  </dl>
                ) : (
                  <p>Sem câmera.</p>
                )}
              </div>
              {quadra.botoes.length === 0 && (
                <div>
                  <h3>Botão</h3>
                  <p>Nenhum botão.</p>
                </div>
              )}
              {quadra.botoes.map((b, i) => (
                <div key={b.id}>
                  <h3>Botão{quadra.botoes.length > 1 && ` ${i + 1}`}</h3>
                  <dl>
                    <div>
                      <dt>Criado em</dt>
                      <dd>{data(b.criadoEm)}</dd>
                    </div>
                    <div>
                      <dt>Último aperto</dt>
                      <dd>{b.vistoEm ? data(b.vistoEm) : "nunca"}</dd>
                    </div>
                    {b.revogadoEm && (
                      <div>
                        <dt>Revogado em</dt>
                        <dd>{data(b.revogadoEm)}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          </details>
        </HorariosDaQuadra>
      </div>
    </main>
  );
}
