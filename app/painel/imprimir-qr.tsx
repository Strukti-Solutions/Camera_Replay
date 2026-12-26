"use client";

// Botão que abre a janela de impressão. Sem JavaScript ele some, e o navegador
// continua imprimindo pelo menu (Ctrl+P) com a mesma folha.
export function ImprimirQr() {
  return (
    <button type="button" className="botao botao-cheio pn-so-js" onClick={() => window.print()}>
      Imprimir QR code
    </button>
  );
}
