// As três telas do painel, na ordem dos menus (em cima no computador, embaixo no celular).
export type Secao = "agenda" | "quadras" | "arena";

export const SECOES: { id: Secao; href: string; nome: string }[] = [
  { id: "agenda", href: "/painel", nome: "Agenda" },
  { id: "quadras", href: "/painel/quadras", nome: "Quadras" },
  { id: "arena", href: "/painel/arena", nome: "Arena" },
];

// A página de uma quadra conta como Quadras.
export function secaoAtiva(caminho: string): Secao {
  if (caminho.startsWith("/painel/quadras")) return "quadras";
  if (caminho.startsWith("/painel/arena")) return "arena";
  return "agenda";
}
