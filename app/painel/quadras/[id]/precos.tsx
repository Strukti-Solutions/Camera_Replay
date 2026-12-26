"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MSG_TENTE_DE_NOVO } from "../../agenda/mensagens";
import { comRede } from "../../com-rede";
import { focoPerdido } from "../../foco";
import { salvarQuadraAction, type EstadoQuadra } from "./actions";

const INICIAL: EstadoQuadra = { erro: null, ok: false, escrito: null };
const texto = (dados: FormData, nome: string) => String(dados.get(nome) ?? "");
const semRede = (dados: FormData): EstadoQuadra => ({
  erro: MSG_TENTE_DE_NOVO, ok: false, escrito: { nome: texto(dados, "nome"), esporte: texto(dados, "esporte") },
});

export function FormularioQuadra({ quadraId, nome, esporte }: { quadraId: string; nome: string; esporte: string }) {
  const [estado, enviar, pendente] = useActionState(comRede(salvarQuadraAction, semRede), INICIAL);
  const [vista, setVista] = useState(INICIAL); // a resposta sai da tela quando a pessoa volta a escrever
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (estado !== INICIAL && focoPerdido()) botao.current?.focus();
  }, [estado]);

  const { erro, ok } = pendente || estado === vista ? INICIAL : estado;
  // O React volta os campos para o defaultValue depois de cada resposta: o que foi salvo ou,
  // se foi recusado, o que a pessoa escreveu. Até ela chegar, eles não aceitam mais nada.
  const campos = estado.escrito ?? { nome, esporte };
  return (
    <section className="pn-secao" aria-labelledby="titulo-nome">
      <h2 id="titulo-nome">Nome e esporte</h2>
      <form action={enviar} onChange={() => setVista(estado)}>
        <input type="hidden" name="quadraId" value={quadraId} />
        <div className="pn-ficha">
          <div className="campo">
            <label htmlFor="quadra-nome">Nome da quadra</label>
            <input id="quadra-nome" name="nome" type="text" maxLength={60} defaultValue={campos.nome} readOnly={pendente} required />
          </div>
          <div className="campo">
            <label htmlFor="quadra-esporte">Esporte (opcional)</label>
            <input
              id="quadra-esporte"
              name="esporte"
              type="text"
              maxLength={40}
              defaultValue={campos.esporte}
              readOnly={pendente}
              placeholder="Ex.: Beach tennis"
            />
          </div>
        </div>
        <p className="erro-form" role="alert">
          {erro}
        </p>
        <div className="pn-ficha-salvar">
          <button ref={botao} type="submit" className="botao" disabled={pendente}>
            {pendente ? "Salvando…" : "Salvar nome e esporte"}
          </button>
          <p className="pn-feito" role="status">
            {ok && "Quadra atualizada."}
          </p>
        </div>
      </form>
    </section>
  );
}
