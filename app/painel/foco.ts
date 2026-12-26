import type { FocusEvent } from "react";

// Um botão que se desliga enquanto espera a resposta, ou que some com ela, larga o foco. Quem
// o devolve pergunta antes: a pessoa pode já estar em outro campo.
export const focoPerdido = () => document.activeElement === null || document.activeElement === document.body;

// Numa faixa que rola de lado, quem anda com o Tab vê a opção por inteiro. O navegador já se dá
// por satisfeito com 32 px dela à vista, e o nome ficava embaixo do botão preso no fim.
export const mostrarPorInteiro = (e: FocusEvent<HTMLElement>) => {
  if (e.target.matches(":focus-visible")) e.target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
};
