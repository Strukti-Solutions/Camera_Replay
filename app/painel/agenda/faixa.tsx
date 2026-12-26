"use client";

import type { ReactNode } from "react";
import { mostrarPorInteiro } from "../foco";

// Dias e quadras: no celular a lista rola de lado, com um botão preso no fim.
export function Faixa({ como: Lista, className, children }: { como: "ol" | "ul"; className: string; children: ReactNode }) {
  return (
    <Lista className={className} onFocus={mostrarPorInteiro}>
      {children}
    </Lista>
  );
}
