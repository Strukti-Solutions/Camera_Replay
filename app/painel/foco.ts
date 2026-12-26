// Um botão que se desliga enquanto espera a resposta, ou que some com ela, larga o foco. Quem
// o devolve pergunta antes: a pessoa pode já estar em outro campo.
export const focoPerdido = () => document.activeElement === null || document.activeElement === document.body;
