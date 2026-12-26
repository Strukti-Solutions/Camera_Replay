// O que dá para fazer com uma foto, pela posição dela na lista. A primeira é a capa.
export function acoesDaFoto(indice: number, total: number): { capa: boolean; antes: boolean; depois: boolean } {
  return { capa: indice > 0, antes: indice > 0, depois: indice < total - 1 };
}
