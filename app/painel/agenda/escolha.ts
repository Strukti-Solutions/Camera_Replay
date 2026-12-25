import { dasAs, juntar, plural, textoValor, type Trecho } from "../textos";
import type { Bloco } from "./quadro";
import type { PedidoAgenda } from "./url";

// O que está escolhido na Agenda: uma reserva, um bloqueio ou livres da mesma quadra. A
// escolha cabe na URL, para funcionar sem JavaScript, e só aponta para o que está no dia.

export type Escolha =
  | { tipo: "nada" }
  | { tipo: "item"; chave: string; cancelando: boolean }
  | { tipo: "livres"; quadraId: string; chaves: string[] };

// O que a barra escreve.
export type Barra =
  | {
      tipo: "reserva"; id: string; quadraId: string; nome: string; onde: string; valor: string; pagamento: string;
      pode: boolean; situacao: string | null; cancelando: boolean; pergunta: string; aviso: string;
    }
  | { tipo: "bloqueio"; id: string; quadraId: string; nome: string; onde: string; pode: boolean }
  | { tipo: "livres"; quadraId: string; nome: string; onde: string; valor: string; botao: string; todos: string | null; h: string[] };

export const NADA: Escolha = { tipo: "nada" };
export const LIVRES_MAX = 48; // BLOQUEIO_MAX_HORARIOS de reservas.ts, que não pode ir para o navegador

const livresDa = (quadraId: string, blocos: Bloco[]) => blocos.filter((b) => b.tipo === "livre" && b.quadraId === quadraId);

// Só o que continua livre, sem repetir, na ordem do dia.
function escolherLivres(quadraId: string, chaves: string[], blocos: Bloco[]): Escolha {
  const ficam = livresDa(quadraId, blocos).filter((b) => chaves.includes(b.chave)).slice(0, LIVRES_MAX);
  return ficam.length > 0 ? { tipo: "livres", quadraId, chaves: ficam.map((b) => b.chave) } : NADA;
}

export function chavesDe(e: Escolha): string[] {
  return e.tipo === "item" ? [e.chave] : e.tipo === "livres" ? e.chaves : [];
}

// Tira da escolha o que deixou de valer.
export function valida(e: Escolha, blocos: Bloco[]): Escolha {
  if (e.tipo === "nada") return NADA;
  if (e.tipo === "livres") return escolherLivres(e.quadraId, e.chaves, blocos);
  const b = blocos.find((x) => x.chave === e.chave);
  if (b?.tipo !== "reserva" && b?.tipo !== "bloqueio") return NADA;
  return { ...e, cancelando: e.cancelando && b.tipo === "reserva" && b.tempo === "futuro" };
}

export function lerEscolha(p: Pick<PedidoAgenda, "dia" | "reserva" | "cancelar" | "livres">, blocos: Bloco[]): Escolha {
  if (p.reserva !== null) return valida({ tipo: "item", chave: p.reserva, cancelando: p.cancelar }, blocos);
  const [quadraId, dia, ...trechos] = (p.livres ?? "").split(".");
  if (dia !== p.dia) return NADA;
  return escolherLivres(quadraId, trechos.map((t) => `${quadraId}.${t}`), blocos);
}

// O que um toque no bloco faz com a escolha.
export function tocar(e: Escolha, b: Bloco, blocos: Bloco[]): Escolha {
  if (b.tipo === "vago") return e;
  if (b.tipo !== "livre") return e.tipo === "item" && e.chave === b.chave ? NADA : { tipo: "item", chave: b.chave, cancelando: false };
  if (e.tipo !== "livres" || e.quadraId !== b.quadraId) return { tipo: "livres", quadraId: b.quadraId, chaves: [b.chave] };
  if (e.chaves.includes(b.chave)) return escolherLivres(e.quadraId, e.chaves.filter((c) => c !== b.chave), blocos);
  return e.chaves.length < LIVRES_MAX ? escolherLivres(e.quadraId, [...e.chaves, b.chave], blocos) : e;
}

export function livresDoDia(quadraId: string, blocos: Bloco[]): Escolha {
  return escolherLivres(quadraId, livresDa(quadraId, blocos).map((b) => b.chave), blocos);
}

// A tela em que se escolhe. `volta` é o endereço dela sem a escolha e sem aviso.
type Tela = { volta: string; dia: string };

// A chave do livre já começa com a quadra: na URL ela aparece uma vez só. Os livres levam
// também o dia, porque o endereço de hoje não o diz e pode ser aberto de novo amanhã.
export function comEscolha({ volta, dia }: Tela, e: Escolha): string {
  if (e.tipo === "nada") return volta;
  const parte =
    e.tipo === "livres"
      ? `livres=${[e.quadraId, dia, ...e.chaves.map((c) => c.slice(e.quadraId.length + 1))].join(".")}`
      : `reserva=${e.chave}${e.cancelando ? "&cancelar=1" : ""}`;
  return `${volta}${volta.includes("?") ? "&" : "?"}${parte}`;
}

// Chegaram dados do servidor. Na mesma tela, a escolha fica, sem o que sumiu. Em outra, vale
// a do endereço dela. Se só o dia mudou, virou meia-noite: a escolha era de ontem.
export function aoReceber(atual: Tela & { escolha: Escolha }, nova: Tela & { inicial: Escolha }, blocos: Bloco[]): Escolha {
  if (nova.volta !== atual.volta) return nova.inicial;
  return nova.dia === atual.dia ? valida(atual.escolha, blocos) : NADA;
}

// Horários encostados viram um trecho só: 21h às 22h e 22h às 23h → 21h às 23h.
function emendar(blocos: Bloco[]): Trecho[] {
  const trechos: Trecho[] = [];
  for (const { inicio, fim } of blocos) {
    const ultimo = trechos.at(-1);
    if (ultimo && inicio <= ultimo.fim) ultimo.fim = Math.max(ultimo.fim, fim);
    else trechos.push({ inicio, fim });
  }
  return trechos;
}

const SITUACAO: Record<Bloco["tempo"], string | null> = { passado: "Já terminou", andamento: "Em andamento", futuro: null };

// `quando` é o dia escrito na barra: "hoje", "sexta, 15 de janeiro".
export function dadosDaBarra(e: Escolha, blocos: Bloco[], quadras: { id: string; nome: string }[], quando: string): Barra | null {
  const onde = (quadraId: string, trechos: Trecho[]) =>
    `${quadras.find((q) => q.id === quadraId)?.nome ?? ""}, ${quando} ${juntar(trechos.map(dasAs))}`;

  if (e.tipo === "nada") return null;
  if (e.tipo === "livres") {
    const { quadraId } = e;
    const livres = livresDa(quadraId, blocos), escolhidos = livres.filter((b) => e.chaves.includes(b.chave));
    const n = escolhidos.length;
    if (n === 0) return null;
    return {
      tipo: "livres",
      quadraId,
      nome: plural(n, "horário livre", "horários livres"),
      onde: onde(quadraId, emendar(escolhidos)),
      valor: textoValor(escolhidos.reduce((s, b) => s + b.centavos, 0)),
      botao: n === 1 ? "Bloquear horário" : `Bloquear ${n} horários`,
      todos:
        n >= Math.min(livres.length, LIVRES_MAX) ? null
        : livres.length > LIVRES_MAX ? `Escolher os ${LIVRES_MAX} primeiros livres do dia`
        : `Escolher os ${livres.length} livres do dia`,
      h: escolhidos.map((b) => `${b.inicio}-${b.fim}`),
    };
  }

  const b = blocos.find((x) => x.chave === e.chave);
  if (!b) return null;
  const { chave: id, quadraId } = b, pode = b.tempo === "futuro", lugar = onde(quadraId, [b]);
  if (b.tipo === "bloqueio") {
    return { tipo: "bloqueio", id, quadraId, nome: b.titulo || "Horário bloqueado", onde: `${lugar}. Bloqueado por você.`, pode };
  }
  const valor = textoValor(b.centavos);
  return {
    tipo: "reserva",
    id,
    quadraId,
    nome: b.titulo,
    onde: lugar,
    valor,
    pagamento: b.online ? "pago online" : b.tempo === "passado" ? "na arena" : "a receber na arena",
    pode,
    situacao: SITUACAO[b.tempo],
    cancelando: e.cancelando && pode,
    pergunta: `Cancelar a reserva de ${b.titulo}?`,
    aviso: `${b.online ? `Os ${valor} pagos online voltam inteiros para o jogador. ` : ""}O horário fica livre e o jogador recebe um e-mail.`,
  };
}
