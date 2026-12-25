import Link from "next/link";

// Link "← Voltar" das telas internas (ou "← Quadras": o nome de para onde volta).
// Link comum, e não history.back(): funciona sem JavaScript e quando a pessoa
// chegou direto pelo QR, sem página anterior.
export function LinkVoltar({ href, texto = "Voltar" }: { href: string; texto?: string }) {
  return (
    <p className="voltar">
      <Link href={href}>
        <span aria-hidden="true">←</span> {texto}
      </Link>
    </p>
  );
}
