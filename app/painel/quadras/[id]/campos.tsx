import type { ComponentProps } from "react";
import { nomeLongo, ORDEM_DIAS, type ErroDeCampo, type Rascunho } from "./semana";

// Início, fim e preço de um horário, na barra e no painel "Novo horário". Quem usa põe a
// mensagem num elemento com o id `<prefixo>-erro`.
const CAMPOS: { nome: keyof Rascunho; rotulo: string; input: ComponentProps<"input"> }[] = [
  { nome: "inicio", rotulo: "Início", input: { type: "time" } },
  { nome: "fim", rotulo: "Fim", input: { type: "time" } },
  { nome: "preco", rotulo: "Preço (R$)", input: { type: "text", inputMode: "decimal", maxLength: 15, autoComplete: "off", placeholder: "80,00" } },
];

export function CamposDoHorario({
  prefixo, v, erro, aoMudar,
}: { prefixo: string; v: Rascunho; erro: ErroDeCampo | null; aoMudar: (v: Rascunho) => void }) {
  return CAMPOS.map(({ nome, rotulo, input }) => {
    const id = `${prefixo}-${nome}`, invalido = erro?.campo === nome;
    return (
      <div key={nome} className="campo">
        <label htmlFor={id}>{rotulo}</label>
        <input
          {...input}
          id={id}
          name={nome}
          required
          value={v[nome]}
          aria-invalid={invalido || undefined}
          aria-describedby={invalido ? `${prefixo}-erro` : undefined}
          onChange={(e) => aoMudar({ ...v, [nome]: e.target.value })}
        />
      </div>
    );
  });
}

// `abertos`: os dias que podem ser escolhidos. Sem ele, todos.
export function EscolhaDoDia({
  rotulo, dia, abertos, aoMudar,
}: { rotulo: string; dia: number; abertos?: number[]; aoMudar: (dia: number) => void }) {
  return (
    <div className="campo">
      <label htmlFor="escolha-dia">{rotulo}</label>
      <select id="escolha-dia" name="dia" value={dia} onChange={(e) => aoMudar(Number(e.target.value))}>
        {ORDEM_DIAS.map((d) => {
          const fechado = abertos !== undefined && !abertos.includes(d);
          return (
            <option key={d} value={d} disabled={fechado}>
              {nomeLongo(d)}
              {fechado && " (fechado)"}
            </option>
          );
        })}
      </select>
    </div>
  );
}
