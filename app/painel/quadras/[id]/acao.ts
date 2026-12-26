import { useActionState, useEffect, useRef, useState } from "react";
import { MSG_TENTE_DE_NOVO } from "../../agenda/mensagens";
import { comRede } from "../../com-rede";
import type { EstadoHorario } from "./actions";

const INICIAL: EstadoHorario = { erro: null, mensagem: null, versao: 0 };
const semRede = (): EstadoHorario => ({ erro: MSG_TENTE_DE_NOVO, mensagem: null, versao: 1 });

// Uma ação de horário. Deu certo: quem chamou recebe a mensagem do servidor, para fechar e
// mostrar. Recusada: o erro fica até `esquecer`, quando a pessoa mexe no que enviou, e o foco
// volta para o botão, que o perde enquanto está desligado.
export function useAcaoDeHorario(
  acao: (estado: EstadoHorario, dados: FormData) => Promise<EstadoHorario>,
  aoConcluir: (mensagem: string) => void,
  aoAgir?: (emCurso: boolean) => void,
) {
  const [estado, enviar, pendente] = useActionState(comRede(acao, semRede), INICIAL);
  const [esquecida, setEsquecida] = useState(INICIAL);
  const form = useRef<HTMLFormElement>(null);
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
    else form.current?.querySelector<HTMLElement>("button[type=submit]")?.focus();
  }, [estado]);
  return { erro: pendente || estado === esquecida ? null : estado.erro, esquecer: () => setEsquecida(estado), enviar, pendente, form };
}
