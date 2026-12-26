import { useActionState, useEffect, useRef, useState } from "react";
import type { EstadoFotos } from "./actions";
import type { AcoesFotos } from "./fotos";
import { reduzirFoto } from "./reduzir";

// Copiados de app/lib (lá importam node:crypto e o banco, que não vêm para o navegador).
const FOTO_MAX_BYTES = 2 * 1024 * 1024;
const MSG_GRANDE = "Foto grande demais (máximo 2 MB).";
const MSG_ENVIO_FALHOU = "Não foi possível enviar a foto. Tente de novo.";

const INICIAL: EstadoFotos = { erro: null, enviadas: 0, versao: 0 };

type Progresso = { atual: number; total: number };
type Resultado = { erro: string | null; enviadas: number };

export function textoDoEnvio(progresso: Progresso | null, resultado: Resultado | null): string | null {
  if (progresso) return `Enviando ${progresso.atual} de ${progresso.total}…`;
  if (!resultado || resultado.erro || resultado.enviadas === 0) return null;
  return resultado.enviadas === 1 ? "Foto enviada." : `${resultado.enviadas} fotos enviadas.`;
}

export function erroDoEnvio(resultado: Resultado | null): string | null {
  if (!resultado?.erro) return null;
  const { erro, enviadas } = resultado;
  return enviadas > 0 ? `${enviadas} enviada${enviadas === 1 ? "" : "s"}. ${erro}` : erro;
}

// O envio de fotos, do dono e do super admin: sem JavaScript, `acaoForm` manda os arquivos
// originais; com ele, `enviarEscolhidas` manda uma foto por vez, já reduzida no navegador.
export function useEnvioDeFotos({
  quadraId, vagas, enviar, arenaId,
}: {
  quadraId: string | null; // null = fotos da arena
  vagas: number;
  enviar: AcoesFotos["enviar"];
  arenaId?: string; // só o super admin manda
}) {
  const [estado, acaoForm, pendenteForm] = useActionState(enviar, INICIAL);
  const [montado, setMontado] = useState(false);
  const [progresso, setProgresso] = useState<Progresso | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => setMontado(true), []);
  useEffect(() => {
    if (estado.versao > 0) setResultado({ erro: estado.erro, enviadas: estado.enviadas });
  }, [estado]);

  // Uma foto por vez, para mostrar o progresso.
  async function enviarEscolhidas(arquivos: File[]) {
    const lote = arquivos.slice(0, vagas);
    let enviadas = 0;
    let erro: string | null = arquivos.length > vagas ? `Só cabem mais ${vagas} ${vagas === 1 ? "foto" : "fotos"}.` : null;
    let versao = 0;
    try {
      for (const [i, arquivo] of lote.entries()) {
        setProgresso({ atual: i + 1, total: lote.length });
        const reduzida = await reduzirFoto(arquivo);
        // Acima do limite nem sai do aparelho (o servidor recusaria o corpo inteiro).
        if (reduzida.size > FOTO_MAX_BYTES) {
          erro = MSG_GRANDE;
          break;
        }
        const form = new FormData();
        form.set("quadraId", quadraId ?? "");
        if (arenaId) form.set("arenaId", arenaId);
        form.set("foto", reduzida, arquivo.name);
        const r = await enviar({ ...INICIAL, versao: versao++ }, form);
        if (r.erro) {
          erro = r.erro;
          break;
        }
        enviadas++;
      }
    } catch {
      // Rede caiu ou o servidor recusou o pedido: a tela não pode ficar presa em "Enviando…".
      erro = MSG_ENVIO_FALHOU;
    } finally {
      setProgresso(null);
      setResultado({ erro, enviadas });
      if (campo.current) campo.current.value = "";
    }
  }

  return {
    acaoForm,
    campo,
    montado,
    enviando: progresso !== null || pendenteForm,
    progresso,
    resultado,
    respostaDoForm: estado.versao > 0 ? estado : null, // sem JavaScript, é ela que diz como foi
    enviarEscolhidas,
  };
}
