import type { Viewport } from "next";
import { sairAction } from "@/app/entrar/actions";
import { Topo } from "@/app/componentes/topo";
import { MenuDeBaixo } from "./menu-de-baixo";
import { NavegacaoPainel } from "./navegacao";
import { exigirSessao } from "./sessao-atual";
import "./painel.css";

// Tudo sob /painel exige sessão; o redirecionamento acontece aqui.
export const dynamic = "force-dynamic";

// A faixa escura é a primeira coisa da tela nos dois temas: a barra do navegador
// acompanha. `cover` leva o menu de baixo até a borda do aparelho.
export const viewport: Viewport = {
  themeColor: "#08121d",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const sessao = await exigirSessao();
  return (
    <div className="pn-casca">
      <Topo fixo sobre rotulo={sessao.arenaNome}>
        <NavegacaoPainel />
        <form action={sairAction}>
          <button type="submit" className="cabecalho-sair">Sair</button>
        </form>
      </Topo>
      {children}
      <MenuDeBaixo />
    </div>
  );
}
