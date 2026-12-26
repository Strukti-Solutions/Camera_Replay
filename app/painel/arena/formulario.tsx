"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { UFS, type EnderecoArena } from "@/app/lib/arena-dono";
import { MSG_TENTE_DE_NOVO } from "../agenda/mensagens";
import { comRede } from "../com-rede";
import { focoPerdido } from "../foco";
import { salvarArenaAction, type EstadoArena } from "./actions";
import { camposDoForm, camposSalvos } from "./campos";

const INICIAL: EstadoArena = { erro: null, ok: null, escrito: null };
const semRede = (dados: FormData): EstadoArena => ({ erro: MSG_TENTE_DE_NOVO, ok: null, escrito: camposDoForm(dados) });

export function FormularioArena({ nome, endereco }: { nome: string; endereco: EnderecoArena | null }) {
  const [estado, enviar, pendente] = useActionState(comRede(salvarArenaAction, semRede), INICIAL);
  const [vista, setVista] = useState(INICIAL); // a resposta sai da tela quando a pessoa volta a escrever
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (estado !== INICIAL && focoPerdido()) botao.current?.focus();
  }, [estado]);

  const { erro, ok } = pendente || estado === vista ? INICIAL : estado;
  // O React volta os campos para o defaultValue depois de cada resposta: o que foi salvo ou,
  // se foi recusado, o que a pessoa escreveu. Até ela chegar, eles não aceitam mais nada.
  const campos = estado.escrito ?? camposSalvos(nome, endereco);
  return (
    <form action={enviar} onChange={() => setVista(estado)}>
      <div className="pn-endereco">
        <div className="campo">
          <label htmlFor="nome">Nome da arena</label>
          <input id="nome" name="nome" type="text" maxLength={80} defaultValue={campos.nome} readOnly={pendente} required />
        </div>
        <div className="campo pn-c4">
          <label htmlFor="rua">Rua</label>
          <input
            id="rua"
            name="rua"
            type="text"
            autoComplete="address-line1"
            maxLength={120}
            defaultValue={campos.rua}
            readOnly={pendente}
            required
          />
        </div>
        <div className="campo pn-c2">
          <label htmlFor="numero">Número</label>
          <input id="numero" name="numero" type="text" maxLength={20} defaultValue={campos.numero} readOnly={pendente} required />
        </div>
        <div className="campo pn-c3">
          <label htmlFor="bairro">Bairro (opcional)</label>
          <input id="bairro" name="bairro" type="text" maxLength={80} defaultValue={campos.bairro} readOnly={pendente} />
        </div>
        <div className="campo pn-c3">
          <label htmlFor="cep">CEP</label>
          <input
            id="cep"
            name="cep"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={9}
            pattern="\d{5}-?\d{3}"
            title="O CEP deve ter 8 dígitos."
            defaultValue={campos.cep}
            readOnly={pendente}
            required
          />
        </div>
        <div className="campo pn-c4">
          <label htmlFor="cidade">Cidade</label>
          <input
            id="cidade"
            name="cidade"
            type="text"
            autoComplete="address-level2"
            maxLength={80}
            defaultValue={campos.cidade}
            readOnly={pendente}
            required
          />
        </div>
        <div className="campo pn-c2">
          <label htmlFor="uf">UF</label>
          {/* <select> não tem readOnly. */}
          <select id="uf" name="uf" key={campos.uf} defaultValue={campos.uf} disabled={pendente} required>
            <option value="" disabled>
              Escolha
            </option>
            {UFS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="erro-form" role="alert">
        {erro}
      </p>
      <div className="pn-ficha-salvar">
        <button ref={botao} type="submit" className="botao botao-cheio" disabled={pendente}>
          {pendente ? "Salvando…" : "Salvar arena"}
        </button>
        <p className="pn-feito" role="status">
          {ok}
        </p>
      </div>
    </form>
  );
}
