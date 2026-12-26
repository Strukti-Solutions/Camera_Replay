"use client";

import { Confirmar } from "@/app/painel/quadras/[id]/formularios";
import { apagarFotoAction, capaFotoAction, enviarFotosAction, moverFotoAction } from "./actions";
import { erroDoEnvio, textoDoEnvio, useEnvioDeFotos } from "./envio";

type Props = {
  quadraId: string | null; // null = fotos da arena
  fotos: { id: string }[];
  max: number;
  armazenamento: boolean; // R2 configurado
  rotulo: string; // "da arena" ou "da quadra"
  // Super admin: ações dele, a arena num campo oculto e as imagens pela rota /admin/fotos.
  // Sem isto, valem as ações do dono (arena da sessão) e a rota pública.
  admin?: { acoes: AcoesFotos; arenaId: string };
};

export type AcoesFotos = {
  enviar: typeof enviarFotosAction;
  apagar: typeof apagarFotoAction;
  mover: typeof moverFotoAction;
  capa: typeof capaFotoAction;
};

const ACOES_DO_DONO: AcoesFotos = {
  enviar: enviarFotosAction, apagar: apagarFotoAction, mover: moverFotoAction, capa: capaFotoAction,
};

// Fotos do dono: grade com capa, mover, usar como capa e apagar; envio com a
// foto reduzida no navegador. Sem JavaScript, o formulário envia o arquivo original.
export function FotosDoDono({ quadraId, fotos, max, armazenamento, rotulo, admin }: Props) {
  const acoes = admin?.acoes ?? ACOES_DO_DONO;
  const arena = admin ? <input type="hidden" name="arenaId" value={admin.arenaId} /> : null;
  const srcFoto = (id: string) => (admin ? `/admin/fotos/${id}` : `/fotos/${id}`);
  const vagas = Math.max(0, max - fotos.length);
  const { acaoForm, campo, montado, enviando, progresso, resultado, enviarEscolhidas } = useEnvioDeFotos({
    quadraId, vagas, enviar: acoes.enviar, arenaId: admin?.arenaId,
  });
  const erro = erroDoEnvio(resultado);

  return (
    <div className="ft">
      <p className="ft-contador">
        {fotos.length} de {max} fotos
        {fotos.length > 0 && " · a primeira é a capa"}
      </p>
      {fotos.length > 0 && (
        <ul className="ft-grade">
          {fotos.map((f, i) => (
            <li key={f.id} className="ft-item">
              <div className="ft-moldura">
                {/* eslint-disable-next-line @next/next/no-img-element -- rota própria, já com cache */}
                <img src={srcFoto(f.id)} alt={`Foto ${i + 1} ${rotulo}`} loading="lazy" />
                {i === 0 && <span className="ft-capa">Capa</span>}
              </div>
              <div className="ft-acoes">
                <form action={acoes.mover}>
                  {arena}
                  <input type="hidden" name="fotoId" value={f.id} />
                  <input type="hidden" name="direcao" value="-1" />
                  <button type="submit" className="botao ft-seta" disabled={i === 0} aria-label={`Mover foto ${i + 1} para a esquerda`}>
                    ‹
                  </button>
                </form>
                <form action={acoes.mover}>
                  {arena}
                  <input type="hidden" name="fotoId" value={f.id} />
                  <input type="hidden" name="direcao" value="1" />
                  <button
                    type="submit"
                    className="botao ft-seta"
                    disabled={i === fotos.length - 1}
                    aria-label={`Mover foto ${i + 1} para a direita`}
                  >
                    ›
                  </button>
                </form>
                {i > 0 && (
                  <form action={acoes.capa}>
                    {arena}
                    <input type="hidden" name="fotoId" value={f.id} />
                    <button type="submit" className="botao" aria-label={`Usar foto ${i + 1} como capa`}>
                      Capa
                    </button>
                  </form>
                )}
                {armazenamento && (
                  <Confirmar
                    rotuloAcessivel={`Apagar foto ${i + 1}`}
                    acao={acoes.apagar}
                    campo="fotoId"
                    valor={f.id}
                    extras={admin ? { arenaId: admin.arenaId } : undefined}
                    rotulo="Apagar"
                    pergunta={`Apagar a foto ${i + 1}? Não dá para desfazer.`}
                    confirmar="Sim, apagar foto"
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!armazenamento ? (
        <p className="suave" role="status">
          Armazenamento de fotos não configurado.
        </p>
      ) : vagas === 0 ? (
        <p className="suave">Limite de fotos atingido.</p>
      ) : (
        <form
          action={acaoForm}
          className="ft-envio"
          onSubmit={(e) => {
            e.preventDefault();
            const arquivos = [...(campo.current?.files ?? [])];
            if (arquivos.length > 0 && !enviando) void enviarEscolhidas(arquivos);
          }}
        >
          <input type="hidden" name="quadraId" value={quadraId ?? ""} />
          {arena}
          <label className="botao botao-cheio ft-escolher">
            {enviando ? "Enviando…" : "Adicionar fotos"}
            <input
              ref={campo}
              className="ft-arquivo"
              type="file"
              name="foto"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={enviando}
              onChange={(e) => {
                if (montado) e.currentTarget.form?.requestSubmit();
              }}
            />
          </label>
          {/* Sem JavaScript, o envio é por este botão. */}
          <button type="submit" className="botao" hidden={montado}>
            Enviar
          </button>
          <span className="suave">JPEG, PNG ou WebP, até 2 MB.</span>
        </form>
      )}

      <p className="ft-status" role="status" aria-live="polite">
        {textoDoEnvio(progresso, resultado)}
      </p>
      {erro && (
        <p className="erro-form" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
