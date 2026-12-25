import { unstable_rethrow } from "next/navigation";

type Acao<E> = (estado: E, dados: FormData) => Promise<E>;

// Sem rede, a chamada de uma ação falha antes de chegar ao servidor, e o Next trocaria a
// página inteira por uma tela de erro. No navegador ela vira uma recusa, com o que foi
// escrito. No servidor vai a própria ação: é ela que faz o formulário funcionar sem JavaScript.
export function comRede<E>(acao: Acao<E>, semRede: (dados: FormData) => E): Acao<E> {
  if (typeof window === "undefined") return acao;
  return async (estado, dados) => {
    try {
      return await acao(estado, dados);
    } catch (e) {
      unstable_rethrow(e); // a volta de uma ação é um redirecionamento
      return semRede(dados);
    }
  };
}
