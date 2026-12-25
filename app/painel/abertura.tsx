import type { ReactNode } from "react";

// Faixa escura no alto das telas do painel, igual nos dois temas. Passa por trás
// do topo e não sai na impressão. `cena` fica atrás do texto.
export function Abertura({
  titulo, voltar, cena, children,
}: {
  titulo: string;
  voltar?: ReactNode;
  cena?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="pn-abertura nao-imprimir">
      {cena}
      <div className="miolo-largo pn-abertura-texto">
        {voltar}
        <h1>{titulo}</h1>
        {children}
      </div>
    </header>
  );
}
