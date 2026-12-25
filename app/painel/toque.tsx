"use client";

import { useLinkStatus } from "next/link";

// Dentro de um Link: um traço que pulsa enquanto a tela pedida não chega. O CSS só o
// acende depois de 120 ms, para a troca rápida não piscar.
export function Toque() {
  const { pending } = useLinkStatus();
  return <span className={pending ? "pn-toque pn-toque-aceso" : "pn-toque"} aria-hidden="true" />;
}
