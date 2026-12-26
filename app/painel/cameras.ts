import { momento, plural } from "./textos";

// Estado da câmera de uma quadra, igual nas três telas do painel. Só "sem-sinal" é
// alerta: o sistema só se conecta a câmera com botão ativo, então a falta do botão
// não pode parecer defeito.
export type EstadoCamera = "sem-camera" | "no-ar" | "falta-botao" | "nunca-conectou" | "sem-sinal";

export type QuadraComCamera = {
  id: string;
  nome: string;
  camera: { online: boolean; vistoEm: Date | null } | null;
  botoesAtivos: number;
};

// Vale a primeira linha que servir.
export function estadoDaCamera(q: Pick<QuadraComCamera, "camera" | "botoesAtivos">): EstadoCamera {
  if (!q.camera) return "sem-camera";
  if (q.camera.online) return "no-ar";
  if (q.botoesAtivos === 0) return "falta-botao";
  return q.camera.vistoEm ? "sem-sinal" : "nunca-conectou";
}

export const CAMERA_NA_AGENDA: Record<EstadoCamera, string> = {
  "sem-camera": "Sem câmera",
  "no-ar": "Câmera no ar",
  "falta-botao": "Ainda não grava",
  "nunca-conectou": "Ainda não grava",
  "sem-sinal": "Sem sinal",
};

export const CAMERA_POR_EXTENSO: Record<EstadoCamera, string> = {
  "sem-camera": "Sem câmera",
  "no-ar": "Câmera no ar",
  "falta-botao": "Câmera instalada",
  "nunca-conectou": "Câmera ainda não conectou",
  "sem-sinal": "Câmera sem sinal",
};

const NAO_GRAVA = "Esta quadra ainda não grava lances.";
const AJUDA: Record<EstadoCamera, string | null> = {
  "sem-camera": `${NAO_GRAVA} A Strukti instala a câmera e o botão.`,
  "no-ar": null,
  "falta-botao": `${NAO_GRAVA} Falta o botão, que a Strukti instala.`,
  "nunca-conectou": `${NAO_GRAVA} A câmera ainda não conectou. Fale com a Strukti.`,
  "sem-sinal": "Sem a câmera, o botão não salva lances. Confira a tomada e a internet da câmera. Se não voltar, chame a Strukti.",
};

// Um aparelho na abertura da quadra: o que é e desde quando.
export type Aparelho = { texto: string; detalhe: string | null };

export function cameraNaQuadra(q: Pick<QuadraComCamera, "camera" | "botoesAtivos">, agora: Date): Aparelho & { ajuda: string | null } {
  const estado = estadoDaCamera(q), visto = q.camera?.vistoEm;
  const detalhe = estado === "no-ar" ? "vista há menos de 1 min" : estado === "sem-sinal" && visto ? `vista ${momento(visto, agora)}` : null;
  return { texto: CAMERA_POR_EXTENSO[estado], detalhe, ajuda: AJUDA[estado] };
}

// O sistema só vê o botão quando alguém aperta: `vistoEm` é o último aperto.
export function botaoNaQuadra(botoes: { vistoEm: Date | null; revogadoEm: Date | null }[], agora: Date): Aparelho {
  const ativos = botoes.filter((b) => b.revogadoEm === null);
  if (ativos.length === 0) return { texto: "Sem botão de replay", detalhe: null };
  const apertos = ativos.flatMap((b) => (b.vistoEm ? [b.vistoEm.getTime()] : []));
  return { texto: "Botão", detalhe: apertos.length === 0 ? "nunca apertado" : `último aperto ${momento(new Date(Math.max(...apertos)), agora)}` };
}

// Os avisos na abertura da Agenda. Com uma parada, o aviso abre aquela quadra.
export function camerasDaAbertura(quadras: QuadraComCamera[]): {
  noAr: string | null;
  parada: { texto: string; href: string } | null;
} {
  const noAr = quadras.filter((q) => estadoDaCamera(q) === "no-ar").length;
  const paradas = quadras.filter((q) => estadoDaCamera(q) === "sem-sinal");
  return {
    noAr: noAr === 0 ? null : quadras.length === 1 ? "Câmera no ar" : plural(noAr, "câmera no ar", "câmeras no ar"),
    parada:
      paradas.length === 0
        ? null
        : paradas.length === 1
          ? { texto: `${paradas[0].nome} sem sinal`, href: `/painel/quadras/${paradas[0].id}` }
          : { texto: `${paradas.length} câmeras sem sinal`, href: "/painel/quadras" },
  };
}
