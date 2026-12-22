"use client";

import { useEffect, useRef, useState } from "react";
import {
  ALTURA_CAMERA, equipamento, lente, PROPORCAO, QUADRAS, suave, trajeto,
  type FormatoDaCena, type Ponto, type TipoDeQuadra,
} from "./cena/geometria";

// Largura do desenho da bola e das luzes; o CSS estica junto com a imagem.
const LARGURA: Record<FormatoDaCena, number> = { larga: 1320, alta: 780 };
const CELULAR = "(max-width: 55.99rem)";
const SEM_MOVIMENTO = "(prefers-reduced-motion: reduce)";

const PARADA = 1.3; // s parado no fim do lance: botão, câmera
const VOLTA = 1.1; // s voltando rápido
const DESCANSO = 0.5;

function carregar(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

function brilho(x: CanvasRenderingContext2D, cx: number, cy: number, raio: number, cor: string, forca: number) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, raio);
  g.addColorStop(0, `rgb(${cor} / ${forca})`);
  g.addColorStop(0.3, `rgb(${cor} / ${forca * 0.35})`);
  g.addColorStop(1, `rgb(${cor} / 0)`);
  x.fillStyle = g;
  x.fillRect(cx - raio, cy - raio, raio * 2, raio * 2);
}

// Desenha um lance por cima da imagem parada: rastro, bola e luzes. O que passa
// na frente da bola (rede, vidro, poste) apaga a bola pela própria transparência,
// então a imagem de baixo aparece no lugar.
async function montar(tela: HTMLCanvasElement, tipo: TipoDeQuadra, formato: FormatoDaCena, vale: () => boolean) {
  const base = `/cena/${tipo}-${formato}`;
  const [rede, frente, luz] = await Promise.all(["rede", "frente", "luz"].map((c) => carregar(`${base}-${c}.webp`)));
  // A tela girou ou a quadra mudou durante a espera: outro pedido cuida do canvas.
  if (!vale()) return null;
  const L = LARGURA[formato];
  const A = Math.round(L / PROPORCAO[formato]);
  const x = tela.getContext("2d");
  if (!x) return null;
  tela.width = L;
  tela.height = A;
  const q = QUADRAS[tipo];
  const { projeta } = lente(q, L, A, formato);
  const eq = equipamento(q);
  const { duracao, em } = trajeto(q);
  const alta = formato === "alta";
  const cor = tipo === "beach" || tipo === "volei" ? "190 250 252" : "95 227 232";
  const ciclo = duracao + PARADA + VOLTA + DESCANSO;
  // A jogada se apaga antes de chegar ao texto.
  const visivel = (p: readonly number[]) => (alta ? suave(A * 0.03, A * 0.12, p[1]) : suave(L * 0.4, L * 0.51, p[0]));
  const tirar = (img: HTMLImageElement) => {
    x.globalCompositeOperation = "destination-out";
    x.drawImage(img, 0, 0, L, A);
    x.globalCompositeOperation = "source-over";
  };

  return (segundos: number) => {
    let t = segundos % ciclo;
    let voltando = false;
    let fim = 0;
    if (t > duracao + PARADA) {
      voltando = true;
      t = Math.max(0, duracao * (1 - (t - duracao - PARADA) / VOLTA));
    } else if (t > duracao) {
      fim = Math.max(0, t - duracao - 0.15);
      t = duracao;
    }
    const toque = fim > 0 ? Math.max(0, 1 - fim / 0.7) : 0;
    const pulso = fim > 0.3 ? Math.max(0, 1 - (fim - 0.3) / 0.8) : 0;

    x.clearRect(0, 0, L, A);
    if (pulso > 0) {
      x.globalAlpha = Math.min(1, pulso * 1.3);
      x.drawImage(luz, 0, 0, L, A);
      x.globalAlpha = 1;
    }
    for (let a = 0; a < t; a += 0.055) {
      const p = projeta(em(a));
      x.fillStyle = `rgb(${cor} / ${0.62 * (1 - ((t - a) / duracao) * 0.55) * visivel(p)})`;
      x.beginPath();
      x.arc(p[0], p[1], Math.max(alta ? 2.3 : 1.6, q.raio * 0.3 * p[2]), 0, 7);
      x.fill();
    }
    if (!voltando) {
      x.lineCap = "round";
      for (let i = 0; i < 16; i++) {
        const a = projeta(em(t - i * 0.02));
        const b = projeta(em(t - (i + 1) * 0.02));
        x.strokeStyle = `rgb(${cor} / ${0.8 * (1 - i / 16) * visivel(a)})`;
        x.lineWidth = Math.max(alta ? 7 : 5, q.raio * 1.5 * a[2]) * (1 - i / 18);
        x.beginPath();
        x.moveTo(a[0], a[1]);
        x.lineTo(b[0], b[1]);
        x.stroke();
      }
    }
    const p = em(t);
    const bola = () => {
      const chao = projeta([p[0], 0.01, p[2]]);
      const b = projeta(p);
      const r = Math.max(alta ? 8 : 6, q.raio * b[2]);
      x.globalAlpha = visivel(b);
      x.fillStyle = `rgb(3 10 16 / ${0.6 / (1 + p[1] * 0.5)})`;
      x.beginPath();
      x.ellipse(chao[0], chao[1], r * (1.1 + p[1] * 0.12), r * 0.45, 0, 0, 7);
      x.fill();
      x.fillStyle = q.bola;
      x.beginPath();
      x.arc(b[0], b[1], r, 0, 7);
      x.fill();
      x.fillStyle = "rgb(8 18 29 / 0.26)";
      x.beginPath();
      x.arc(b[0], b[1], r, 0.25, 2.6);
      x.fill();
      x.globalAlpha = 1;
    };
    if (p[0] > q.plano) {
      bola();
      tirar(rede);
    } else {
      tirar(rede);
      bola();
    }
    tirar(frente);

    const b = projeta(eq.botao);
    brilho(x, b[0], b[1], b[2] * (0.3 + 0.5 * toque), "70 226 232", 0.16 + 0.7 * toque);
    const pisca = 0.5 + 0.5 * Math.sin(segundos * 2.4);
    for (const c of eq.cameras) {
      const l = projeta(c.luz);
      brilho(x, l[0], l[1], l[2] * (0.05 + 0.1 * pulso), "255 70 60", 0.45 + 0.4 * pisca);
    }
  };
}

function useMidia(consulta: string): boolean | null {
  const [bate, setBate] = useState<boolean | null>(null);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const ler = () => setBate(m.matches);
    ler();
    m.addEventListener("change", ler);
    return () => m.removeEventListener("change", ler);
  }, [consulta]);
  return bate;
}

// Posição (em % da imagem) das etiquetas da câmera e do botão, sem JavaScript.
function posicoes(tipo: TipoDeQuadra, formato: FormatoDaCena) {
  const q = QUADRAS[tipo];
  const { projeta } = lente(q, PROPORCAO[formato] * 1000, 1000, formato);
  const eq = equipamento(q);
  const em = (p: Ponto) => {
    const [x, y] = projeta(p);
    return { left: `${((x / (PROPORCAO[formato] * 1000)) * 100).toFixed(2)}%`, top: `${(y / 10).toFixed(2)}%` };
  };
  return { cameras: em([eq.px, ALTURA_CAMERA + 0.34, eq.pz]), botao: em(eq.botao), dupla: eq.cameras.length > 1 };
}

function Etiquetas({ tipo, formato }: { tipo: TipoDeQuadra; formato: FormatoDaCena }) {
  const { cameras, botao, dupla } = posicoes(tipo, formato);
  return (
    <div className={`cena-etiquetas cena-so-${formato}`} aria-hidden="true">
      <span className="cena-etiqueta cena-etiqueta-esquerda" style={cameras}>
        {dupla ? "Câmera, gol esquerdo" : "Câmera"}
      </span>
      {dupla && (
        <span className="cena-etiqueta cena-etiqueta-direita" style={cameras}>
          Câmera, gol direito
        </span>
      )}
      <span className="cena-etiqueta cena-etiqueta-botao" style={botao}>
        Botão
      </span>
    </div>
  );
}

// Quadra da abertura da home. A imagem vale sozinha (sem JavaScript ou com
// movimento reduzido); com JavaScript, um lance roda por cima, como um replay:
// vai no tempo da jogada, para, o botão acende e volta rápido.
export function CenaDaQuadra({ tipo }: { tipo: TipoDeQuadra }) {
  const celular = useMidia(CELULAR);
  const calmo = useMidia(SEM_MOVIMENTO);
  const [pausado, setPausado] = useState(false);
  // Só a troca de quadra entra aos poucos: na chegada a imagem já aparece inteira.
  const [anterior, setAnterior] = useState(tipo);
  const [trocou, setTrocou] = useState(false);
  if (tipo !== anterior) {
    setAnterior(tipo);
    setTrocou(true);
  }
  const tela = useRef<HTMLCanvasElement>(null);
  const relogio = useRef(0);
  const anima = celular !== null && calmo === false;
  // Pausar só para o relógio: a cena já montada fica como está.
  const parado = useRef(false);
  const retomar = useRef<(() => void) | null>(null);

  useEffect(() => {
    relogio.current = 0;
  }, [tipo, celular]);

  useEffect(() => {
    parado.current = pausado;
    retomar.current?.();
  }, [pausado]);

  useEffect(() => {
    const t = tela.current;
    if (!t || !anima) return;
    let vivo = true;
    let quadro = 0;
    let antes = 0;
    let naTela = true;
    let desenhar: ((s: number) => void) | null = null;
    t.classList.remove("cena-pronta");

    const passo = (agora: number) => {
      // Aba escondida ou volta de pausa: o relógio não pula.
      relogio.current += Math.min(0.1, antes ? (agora - antes) / 1000 : 0);
      antes = agora;
      desenhar?.(relogio.current);
      quadro = requestAnimationFrame(passo);
    };
    const rodar = () => {
      cancelAnimationFrame(quadro);
      antes = 0;
      if (vivo && desenhar && naTela && !parado.current) quadro = requestAnimationFrame(passo);
    };
    retomar.current = rodar;
    const vigia = new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      rodar();
    });
    montar(t, tipo, celular ? "alta" : "larga", () => vivo)
      .then((d) => {
        if (!vivo || !d) return;
        desenhar = d;
        d(relogio.current);
        t.classList.add("cena-pronta");
        vigia.observe(t);
      })
      .catch(() => {
        // Sem as máscaras fica a imagem parada, que já diz tudo.
      });
    return () => {
      vivo = false;
      retomar.current = null;
      cancelAnimationFrame(quadro);
      vigia.disconnect();
    };
  }, [tipo, celular, anima]);

  return (
    <div className="cena">
      <div className={trocou ? "cena-arte cena-trocou" : "cena-arte"} key={tipo}>
        <picture>
          <source media={CELULAR} srcSet={`/cena/${tipo}-alta.avif`} type="image/avif" />
          <source media={CELULAR} srcSet={`/cena/${tipo}-alta.webp`} type="image/webp" />
          <source
            srcSet={`/cena/${tipo}-larga.avif 1408w, /cena/${tipo}-larga-2x.avif 2200w`}
            sizes="max(1408px, 100vw)"
            type="image/avif"
          />
          <img src={`/cena/${tipo}-larga.webp`} alt="" fetchPriority="high" decoding="async" />
        </picture>
        {anima && <canvas ref={tela} className="cena-tela" aria-hidden="true" />}
        <Etiquetas tipo={tipo} formato="larga" />
        <Etiquetas tipo={tipo} formato="alta" />
      </div>
      {anima && (
        <button
          type="button"
          className="cena-pausa"
          aria-label={pausado ? "Continuar a animação" : "Pausar a animação"}
          onClick={() => setPausado((p) => !p)}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
            {pausado ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
