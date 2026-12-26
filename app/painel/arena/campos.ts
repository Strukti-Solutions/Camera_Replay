import type { EnderecoArena } from "@/app/lib/arena-dono";

// Os campos da tela Arena, como texto: o que está salvo ou o que a pessoa escreveu.
export type CamposArena = { nome: string } & EnderecoArena;

export function camposDoForm(form: FormData): CamposArena {
  const campo = (nome: string) => {
    const valor = form.get(nome);
    return typeof valor === "string" ? valor : "";
  };
  return {
    nome: campo("nome"), rua: campo("rua"), numero: campo("numero"), bairro: campo("bairro"),
    cep: campo("cep"), cidade: campo("cidade"), uf: campo("uf"),
  };
}

// O CEP é guardado só com os dígitos; na tela ele tem o traço.
export function camposSalvos(nome: string, endereco: EnderecoArena | null): CamposArena {
  if (!endereco) return { nome, rua: "", numero: "", bairro: "", cep: "", cidade: "", uf: "" };
  return { nome, ...endereco, cep: endereco.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2") };
}
