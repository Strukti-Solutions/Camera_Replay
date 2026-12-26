import type { ReactNode } from "react";

// Ícones do painel. São enfeite: ao lado de um texto ou dentro de algo que já tem nome.
function Traco({ lado, children }: { lado: number; children: ReactNode }) {
  return (
    <svg
      width={lado} height={lado} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconeCamera({ cortada = false }: { cortada?: boolean }) {
  return (
    <svg viewBox="0 0 24 19" width="19" height="15" aria-hidden="true">
      {cortada ? (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 4h12a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 15 15H3a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 3 4zM16.5 8l6-3.5v10l-6-3.5" />
          <path d="M2 1l18 17" />
        </g>
      ) : (
        <path fill="currentColor" d="M2 3h14a2 2 0 0 1 2 2v2.5L23 4v11l-5-3.5V14a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      )}
    </svg>
  );
}

export function IconeSeta({ para }: { para: "antes" | "depois" }) {
  return <Traco lado={20}><path d={para === "antes" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} /></Traco>;
}

export function IconeLupa() {
  return (
    <Traco lado={20}>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5L21 21" />
    </Traco>
  );
}

export function IconeFechar() {
  return <Traco lado={22}><path d="M6 6l12 12M18 6L6 18" /></Traco>;
}

export function IconeTocar() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path fill="currentColor" d="M7 4l13 8-13 8z" />
    </svg>
  );
}

export function IconeCalendario() {
  return <Traco lado={22}><path d="M4 6.5h16v13H4zM4 10.5h16M8 4v4M16 4v4" /></Traco>;
}
