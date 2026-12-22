import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { BotaoTema } from "./botao-tema";
import { MarcaReplay } from "./marca";
import { lerTema } from "./tema";

// Topo único das telas: marca Replay, rótulo opcional (arena, "Administração"),
// navegação e Sair em `children` e o botão de tema sempre por último. Lê o
// cookie do tema aqui para o botão já sair com o ícone certo.
// `fixo`: acompanha a rolagem (telas do jogador). `sobre`: por cima da abertura
// escura da home, transparente até a página rolar.
export async function Topo({
  children, rotulo, fixo = false, sobre = false,
}: {
  children?: ReactNode;
  rotulo?: string;
  fixo?: boolean;
  sobre?: boolean;
}) {
  const tema = lerTema((await cookies()).get("tema")?.value);
  return (
    <header className={["topo", fixo && "topo-fixo", sobre && "topo-sobre"].filter(Boolean).join(" ")}>
      <div className="miolo-largo topo-miolo">
        <MarcaReplay />
        {rotulo && <p className="topo-rotulo">{rotulo}</p>}
        <div className="topo-acoes">
          {children}
        </div>
        <BotaoTema inicial={tema} />
      </div>
    </header>
  );
}
