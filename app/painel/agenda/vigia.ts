import { deveRecarregar } from "./busca";

// Quando pedir a Agenda de novo a quem volta para a aba. Sem React nem navegador, para ser
// testada: quem liga isto à página é recarrega.tsx.

const OUTRA_TENTATIVA = 5_000;

type Porta = { escondida: boolean; temRede: () => Promise<boolean>; atualizar: () => void };

export function vigiarAba({ escondida, temRede, atualizar }: Porta) {
  let fora = escondida;
  let saiuEm = escondida ? Date.now() : null;
  let aCaminho = false; // pedida, e ainda não chegou à tela
  let fechada = false;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let depois: ReturnType<typeof setTimeout> | undefined;

  async function tentar() {
    clearTimeout(espera);
    const desde = saiuEm;
    if (fora || desde === null) return;
    saiuEm = null;
    if (!deveRecarregar(desde, Date.now())) return;
    const rede = await temRede();
    if (fechada) return;
    if (rede) {
      aCaminho = true;
      return atualizar();
    }
    // Vale a primeira saída, mesmo que a tela tenha apagado de novo durante a pergunta.
    saiuEm = desde;
    espera = setTimeout(tentar, OUTRA_TENTATIVA);
  }

  return {
    saiu() {
      fora = true;
      saiuEm ??= Date.now();
    },
    voltou() {
      fora = false;
      return tentar();
    },
    // O Next joga fora a atualização a caminho quando o endereço troca, e cada toque numa
    // escolha troca o endereço. Pedida de novo na mesma hora, ela entraria numa fila que ele
    // ainda está fechando e se perderia também.
    trocouEndereco() {
      clearTimeout(depois);
      if (aCaminho) depois = setTimeout(() => aCaminho && atualizar());
    },
    chegou() {
      aCaminho = false;
    },
    fechar() {
      fechada = true;
      clearTimeout(espera);
      clearTimeout(depois);
    },
  };
}
