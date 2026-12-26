import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { MSG_TENTE_DE_NOVO } from "../../agenda/mensagens";
import { comRede } from "../../com-rede";
import type { EstadoHorario } from "./actions";

const INICIAL: EstadoHorario = { erro: null, mensagem: null, versao: 0 };
const semRede = (): EstadoHorario => ({ erro: MSG_TENTE_DE_NOVO, mensagem: null, versao: 1 });

// Uma ação de horário. Deu certo: quem chamou recebe a mensagem do servidor, para fechar e
// mostrar. Recusada: o erro fica até `esquecer`, quando a pessoa mexe no que enviou, e o foco
// volta para o botão, que o perde enquanto está desligado. `form` vai inteiro no <form>.
export function useAcaoDeHorario(
  acao: (estado: EstadoHorario, dados: FormData) => Promise<EstadoHorario>,
  aoConcluir: (mensagem: string) => void,
  aoAgir?: (emCurso: boolean) => void,
) {
  const [estado, enviar, pendente] = useActionState(comRede(acao, semRede), INICIAL);
  const [esquecida, setEsquecida] = useState(INICIAL);
  const ref = useRef<HTMLFormElement>(null);
  const ouvintes = useRef({ aoConcluir, aoAgir });
  useEffect(() => {
    ouvintes.current = { aoConcluir, aoAgir };
  });
  useEffect(() => {
    if (pendente) ouvintes.current.aoAgir?.(true);
  }, [pendente]);
  useEffect(() => {
    if (estado.versao === 0) return;
    ouvintes.current.aoAgir?.(false);
    if (estado.erro === null) ouvintes.current.aoConcluir(estado.mensagem ?? "");
    else ref.current?.querySelector<HTMLElement>("button[type=submit]")?.focus();
  }, [estado]);
  // Com `action` no <form>, o React o limpa depois de responder, e as listas de escolha voltam
  // para a primeira opção sem a tela saber: tentar de novo criaria no dia errado.
  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    startTransition(() => enviar(dados));
  }
  return {
    erro: pendente || estado === esquecida ? null : estado.erro,
    esquecer: () => setEsquecida(estado),
    pendente,
    form: { ref, onSubmit: aoEnviar },
  };
}
