import { plural } from "./textos";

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
