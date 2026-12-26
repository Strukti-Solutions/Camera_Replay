import type { MouseEvent } from "react";

// Clique que abre o link em outra aba ou janela: é do navegador, não da tela.
export const outraAba = (e: MouseEvent) => e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;
