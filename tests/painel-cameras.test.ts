import { expect, test } from "vitest";
import { camerasDaAbertura, CAMERA_NA_AGENDA, CAMERA_POR_EXTENSO, estadoDaCamera } from "@/app/painel/cameras";

const VISTO = new Date("2027-01-14T19:12:00Z"); // 16h12
const quadra = (nome: string, camera: { online: boolean; vistoEm: Date | null } | null, botoesAtivos = 1) => ({ id: nome, nome, camera, botoesAtivos });
const NO_AR = quadra("Campo 1", { online: true, vistoEm: VISTO });
const PARADA = quadra("Campo 2", { online: false, vistoEm: VISTO });
const SEM_BOTAO = quadra("Campo 3", { online: false, vistoEm: VISTO }, 0);
const NUNCA = quadra("Campo 4", { online: false, vistoEm: null });
const SEM_CAMERA = quadra("Padel 1", null, 0);

test("vale a primeira linha da tabela que servir", () => {
  const estados = [SEM_CAMERA, NO_AR, SEM_BOTAO, NUNCA, PARADA].map(estadoDaCamera);
  expect(estados).toEqual(["sem-camera", "no-ar", "falta-botao", "nunca-conectou", "sem-sinal"]);
  expect(estadoDaCamera({ ...NO_AR, botoesAtivos: 0 })).toBe("no-ar");
  expect(estados.map((e) => CAMERA_NA_AGENDA[e])).toEqual(["Sem câmera", "Câmera no ar", "Ainda não grava", "Ainda não grava", "Sem sinal"]);
  expect(estados.map((e) => CAMERA_POR_EXTENSO[e])).toEqual(["Sem câmera", "Câmera no ar", "Câmera instalada", "Câmera ainda não conectou", "Câmera sem sinal"]);
});

test("na abertura da Agenda, só câmera sem sinal vira aviso", () => {
  expect(camerasDaAbertura([SEM_BOTAO, NUNCA, SEM_CAMERA])).toEqual({ noAr: null, parada: null });
  expect(camerasDaAbertura([NO_AR])).toEqual({ noAr: "Câmera no ar", parada: null });
  expect(camerasDaAbertura([NO_AR, PARADA])).toEqual({ noAr: "1 câmera no ar", parada: { texto: "Campo 2 sem sinal", href: "/painel/quadras/Campo 2" } });
  expect(camerasDaAbertura([PARADA, PARADA]).parada).toEqual({ texto: "2 câmeras sem sinal", href: "/painel/quadras" });
});
