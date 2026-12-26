"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { MSG_TENTE_DE_NOVO } from "./agenda/mensagens";
import { comRede } from "./com-rede";
import { focoPerdido } from "./foco";

type Estado = { erro: string | null };

const INICIAL: Estado = { erro: null };
const semRede = (): Estado => ({ erro: MSG_TENTE_DE_NOVO });

// O que não dá para desfazer pergunta antes: a pergunta entra no lugar do botão, e "Manter" o
// traz de volta. Sem JavaScript o botão continua à vista, e é ele que fecha a pergunta.
export function PedirConfirmacao({
  acao, campos, rotulo, rotuloAcessivel, pergunta, confirmar,
}: {
  acao: (estado: Estado, dados: FormData) => Promise<Estado>;
  campos: Record<string, string>;
  rotulo: string;
  rotuloAcessivel?: string; // quando há vários botões iguais na tela
  pergunta: ReactNode;
  confirmar: string;
}) {
  const [estado, enviar, pendente] = useActionState(comRede(acao, semRede), INICIAL);
  const [vista, setVista] = useState(INICIAL); // a resposta que ficou para trás ao fechar
  const [recusada] = useState(estado.erro !== null); // sem JavaScript, a página volta com a pergunta aberta e o erro nela
  const caixa = useRef<HTMLDetailsElement>(null);
  const botao = useRef<HTMLElement>(null);
  const texto = useRef<HTMLParagraphElement>(null);
  const sim = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (estado.erro && focoPerdido()) sim.current?.focus();
  }, [estado]);

  return (
    <details
      ref={caixa}
      className="pn-confirmar"
      open={recusada}
      onToggle={(e) => {
        if (e.currentTarget.open) texto.current?.focus();
        else setVista(estado);
      }}
    >
      <summary ref={botao} className="botao botao-perigo" aria-label={rotuloAcessivel}>
        {rotulo}
      </summary>
      <form action={enviar}>
        {Object.entries(campos).map(([nome, valor]) => (
          <input key={nome} type="hidden" name={nome} value={valor} />
        ))}
        <p ref={texto} tabIndex={-1}>
          {pergunta}
        </p>
        <p className="erro-form" role="alert">
          {!pendente && estado !== vista && estado.erro}
        </p>
        <button ref={sim} type="submit" className="botao botao-perigo-cheio" disabled={pendente}>
          {pendente ? "Aguarde…" : confirmar}
        </button>
        <button
          type="button"
          className="botao pn-manter"
          disabled={pendente}
          onClick={() => {
            if (caixa.current) caixa.current.open = false;
            botao.current?.focus();
          }}
        >
          Manter
        </button>
      </form>
    </details>
  );
}
