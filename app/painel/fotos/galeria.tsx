"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { MSG_TENTE_DE_NOVO } from "../agenda/mensagens";
import { jeitoDeRolar } from "../barra-de-baixo";
import { comRede } from "../com-rede";
import { PedirConfirmacao } from "../confirmar";
import { focoPerdido } from "../foco";
import { acoesDaFoto } from "./acoes";
import { apagarFotoAction, capaFotoAction, enviarFotosAction, moverFotoAction } from "./actions";
import { erroDoEnvio, textoDoEnvio, useEnvioDeFotos } from "./envio";

const ORDENS = [
  { nome: "capa", rotulo: "Usar como capa", direcao: null },
  { nome: "antes", rotulo: "Mover antes", direcao: "-1" },
  { nome: "depois", rotulo: "Mover depois", direcao: "1" },
] as const;

// Mudar a ordem não devolve mensagem: a ordem na tela é a resposta.
type Resposta = { erro: string | null };
const SEM_ERRO: Resposta = { erro: null };
const semRede = (): Resposta => ({ erro: MSG_TENTE_DE_NOVO });
async function mudarOrdem(_estado: Resposta, dados: FormData): Promise<Resposta> {
  await (dados.has("direcao") ? moverFotoAction : capaFotoAction)(dados);
  return { erro: null };
}

type Foto = { id: string; indice: number; total: number; apagar: ReactNode };

// A faixa da foto tocada. `pedida` é o botão de ordem que ainda espera resposta.
function AcoesDaFoto({ id, indice, total, apagar, peloTeclado, pedida }: Foto & { peloTeclado: boolean; pedida: RefObject<string> }) {
  const [estado, mudar, mudando] = useActionState(comRede(mudarOrdem, semRede), SEM_ERRO);
  const pode = acoesDaFoto(indice, total);
  const faixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    faixa.current?.scrollIntoView({ block: "nearest", behavior: jeitoDeRolar() });
    if (peloTeclado) faixa.current?.focus({ preventScroll: true }); // ela fica depois de todas as fotos
  }, [peloTeclado]);
  // O botão estava desligado, ou sumiu porque a foto chegou na ponta.
  useEffect(() => {
    if (estado === SEM_ERRO) return;
    const botao = faixa.current?.querySelector<HTMLElement>(`[name="${pedida.current}"]`);
    pedida.current = "";
    if (focoPerdido()) (botao ?? faixa.current)?.focus({ preventScroll: true });
  }, [estado, indice, pedida]);

  function pedir(nome: string, direcao: string | null) {
    pedida.current = nome;
    const dados = new FormData();
    dados.set("fotoId", id);
    if (direcao) dados.set("direcao", direcao);
    startTransition(() => mudar(dados));
  }

  return (
    <div ref={faixa} className="pn-foto-acoes" role="group" aria-labelledby="foto-escolhida" tabIndex={-1}>
      <b id="foto-escolhida" role="status">
        Foto {indice + 1}
      </b>
      {ORDENS.map(
        ({ nome, rotulo, direcao }) =>
          pode[nome] && (
            <button key={nome} name={nome} type="button" className="botao" disabled={mudando} onClick={() => pedir(nome, direcao)}>
              {rotulo}
            </button>
          ),
      )}
      {apagar}
      <p className="erro-form" role="alert">
        {!mudando && estado.erro}
      </p>
    </div>
  );
}

// Sem JavaScript, as mesmas ações ficam embaixo de cada foto, cada uma no seu formulário.
function AcoesSemJs({ id, indice, total, apagar }: Foto) {
  const pode = acoesDaFoto(indice, total);
  return (
    <noscript>
      {ORDENS.map(
        ({ nome, rotulo, direcao }) =>
          pode[nome] && (
            <form key={nome} action={direcao ? moverFotoAction : capaFotoAction}>
              <input type="hidden" name="fotoId" value={id} />
              {direcao && <input type="hidden" name="direcao" value={direcao} />}
              <button type="submit" className="botao" aria-label={`${rotulo}: foto ${indice + 1}`}>
                {rotulo}
              </button>
            </form>
          ),
      )}
      {apagar}
    </noscript>
  );
}

// As fotos da quadra ou da arena na tela do dono: tocar numa mostra o que dá para fazer com ela.
export function GaleriaDoDono({
  quadraId, fotos, max, armazenamento, rotulo,
}: {
  quadraId: string | null; // null = fotos da arena
  fotos: { id: string }[];
  max: number;
  armazenamento: boolean; // R2 configurado
  rotulo: string; // "da quadra" ou "da arena"
}) {
  const vagas = Math.max(0, max - fotos.length);
  const { acaoForm, campo, enviando, progresso, enviarEscolhidas, ...envio } = useEnvioDeFotos({ quadraId, vagas, enviar: enviarFotosAction });
  const resultado = envio.resultado ?? envio.respostaDoForm;
  const [visto, setVisto] = useState<typeof resultado>(null); // o aviso do envio sai quando a pessoa segue adiante
  const aviso = resultado === visto ? null : resultado;
  const [escolhida, setEscolhida] = useState<{ id: string; peloTeclado: boolean } | null>(null);
  const indice = fotos.findIndex((f) => f.id === escolhida?.id);

  const lista = useRef<HTMLUListElement>(null);
  const lugar = useRef(0); // onde estava a foto escolhida
  const pedida = useRef("");
  const [sumiu, setSumiu] = useState(false); // a foto escolhida já tinha sido apagada em outro lugar
  const enviava = useRef(false);
  const focarNaLista = (i: number) => {
    const botoes = lista.current?.querySelectorAll<HTMLElement>("button.pn-foto") ?? [];
    (botoes[Math.min(i, botoes.length - 1)] ?? campo.current)?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (indice !== -1) lugar.current = indice;
    else if (escolhida) {
      // Foi apagada: a faixa saiu, e o foco vai para a foto que ficou no lugar dela. Se o pedido
      // era outro, quem apagou não foi esta tela, e ela diz isso.
      setEscolhida(null);
      setSumiu(pedida.current !== "");
      pedida.current = "";
      if (focoPerdido()) focarNaLista(lugar.current);
    }
  });
  useEffect(() => {
    if (enviava.current && !enviando && focoPerdido()) (campo.current ?? lista.current?.querySelector("button"))?.focus({ preventScroll: true });
    enviava.current = enviando;
  }, [enviando, campo]);
  // Fotos escolhidas antes de a página acordar não ficam esquecidas no campo.
  useEffect(() => {
    if (campo.current?.files?.length) campo.current.form?.requestSubmit();
  }, [campo]);

  const daFoto = (i: number): Foto => ({
    id: fotos[i].id,
    indice: i,
    total: fotos.length,
    apagar: armazenamento && (
      <PedirConfirmacao
        acao={apagarFotoAction}
        campos={{ fotoId: fotos[i].id }}
        rotulo="Apagar"
        rotuloAcessivel={`Apagar a foto ${i + 1}`}
        pergunta={`Apagar a foto ${i + 1}? Não dá para desfazer.`}
        confirmar="Apagar"
      />
    ),
  });

  return (
    <section className="pn-secao" aria-labelledby="titulo-fotos">
      <div className="pn-secao-cabeca">
        <h2 id="titulo-fotos">Fotos {rotulo}</h2>
        <span className="pn-conta">
          {fotos.length} de {max}
        </span>
      </div>
      <ul ref={lista} className="pn-fotos">
        {fotos.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              className="pn-foto"
              aria-pressed={i === indice}
              onClick={(e) => {
                setVisto(resultado);
                setSumiu(false);
                pedida.current = "";
                setEscolhida(i === indice ? null : { id: f.id, peloTeclado: e.detail === 0 });
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- rota própria, já com cache */}
              <img src={`/fotos/${f.id}`} alt={`Foto ${i + 1} ${rotulo}`} loading="lazy" />
              {i === 0 && <small>Capa</small>}
            </button>
            <AcoesSemJs {...daFoto(i)} />
          </li>
        ))}
        {armazenamento && vagas > 0 && (
          <li>
            <form
              action={acaoForm}
              onSubmit={(e) => {
                e.preventDefault();
                const arquivos = [...(campo.current?.files ?? [])];
                if (arquivos.length === 0 || enviando) return;
                setSumiu(false);
                void enviarEscolhidas(arquivos);
              }}
            >
              <input type="hidden" name="quadraId" value={quadraId ?? ""} />
              <label className="pn-foto-nova">
                {enviando ? "Enviando…" : "Adicionar foto"}
                <input
                  ref={campo}
                  type="file"
                  name="foto"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={enviando}
                  aria-describedby="fotos-formatos"
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                />
              </label>
              <noscript>
                <button type="submit" className="botao">
                  Enviar
                </button>
              </noscript>
            </form>
          </li>
        )}
      </ul>
      <p className={progresso ? "pn-dica" : "pn-feito"} role="status">
        {textoDoEnvio(progresso, aviso)}
      </p>
      <p className="erro-form" role="alert">
        {sumiu ? "A foto já tinha sido apagada." : !enviando && erroDoEnvio(aviso)}
      </p>
      {escolhida && indice !== -1 && <AcoesDaFoto key={escolhida.id} {...daFoto(indice)} peloTeclado={escolhida.peloTeclado} pedida={pedida} />}
      {indice === -1 && fotos.length > 0 && (
        <p className="pn-dica">
          A capa é a foto que o jogador vê primeiro.
          <span className="pn-so-js"> Toque numa foto para mudar a ordem ou apagar.</span>
        </p>
      )}
      <p id="fotos-formatos" className="pn-dica" role={armazenamento ? undefined : "status"}>
        {!armazenamento
          ? "Armazenamento de fotos não configurado."
          : vagas === 0
            ? "Limite de fotos atingido."
            : "JPEG, PNG ou WebP, até 2 MB."}
      </p>
    </section>
  );
}
