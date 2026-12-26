import type { ReactNode } from "react";
import type { TipoDeQuadra } from "@/app/componentes/cena/geometria";
import { posicoesDaCena } from "@/app/componentes/cena/posicoes";
import type { HorarioComId } from "@/app/lib/horarios";
import type { detalheQuadra } from "@/app/lib/painel";
import { Abertura } from "../../abertura";
import { botaoNaQuadra, cameraNaQuadra, estadoDaCamera, type Aparelho, type EstadoCamera } from "../../cameras";
import { CenaParada } from "../../cena-parada";
import { IconeCamera } from "../../icones";
import { linhaDaQuadra, precoInteiro } from "../textos";
import { precoInicial } from "./semana";

type Quadra = NonNullable<Awaited<ReturnType<typeof detalheQuadra>>>;

const SINAL: Partial<Record<EstadoCamera, string>> = { "no-ar": "pn-sinal-no-ar", "sem-sinal": "pn-sinal-parado" };

function Estado({ aparelho, icone }: { aparelho: Aparelho; icone?: ReactNode }) {
  return (
    <>
      <b>
        {icone}
        {aparelho.texto}
      </b>{" "}
      {aparelho.detalhe && <small>{aparelho.detalhe}</small>}
    </>
  );
}

// O nome, o preço e o que a câmera e o botão estão fazendo: ao lado deles no poste ou, em
// tela estreita, em lista embaixo do nome.
export function AberturaDaQuadra({
  quadra, tipo, horarios, agora, voltar,
}: { quadra: Quadra; tipo: TipoDeQuadra; horarios: HorarioComId[]; agora: Date; voltar: ReactNode }) {
  const q = { camera: quadra.camera, botoesAtivos: quadra.botoes.filter((b) => b.revogadoEm === null).length };
  const estado = estadoDaCamera(q);
  const camera = cameraNaQuadra(q, agora);
  // Quando falta só o botão, a câmera cortada pareceria defeito.
  const daCamera = <Estado aparelho={camera} icone={<IconeCamera cortada={estado !== "no-ar" && estado !== "falta-botao"} />} />;
  const doBotao = <Estado aparelho={botaoNaQuadra(quadra.botoes, agora)} />;
  const lugar = posicoesDaCena(tipo, "larga");
  return (
    <Abertura
      titulo={quadra.nome}
      voltar={voltar}
      cena={
        <CenaParada tipo={tipo} perto>
          <p className={["pn-aparelho pn-aparelho-camera", SINAL[estado]].filter(Boolean).join(" ")} style={{ top: lugar.cameras.top }}>
            {daCamera}
          </p>
          <p className="pn-aparelho pn-aparelho-botao" style={lugar.botao}>
            {doBotao}
          </p>
        </CenaParada>
      }
    >
      <p className="pn-abertura-linha">{precoInteiro(linhaDaQuadra({ esporte: quadra.esporte, ...precoInicial(horarios) }))}</p>
      <ul className="pn-aparelhos">
        <li className={SINAL[estado]}>{daCamera}</li>
        <li>{doBotao}</li>
      </ul>
      {camera.ajuda && <p className={estado === "sem-sinal" ? "pn-ajuda pn-ajuda-parada" : "pn-ajuda"}>{camera.ajuda}</p>}
    </Abertura>
  );
}
