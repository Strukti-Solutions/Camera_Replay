import QRCode from "qrcode";
import { AssinaturaStrukti } from "@/app/componentes/marca";
import { urlDaArena } from "../apresentacao";
import { ImprimirQr } from "../imprimir-qr";

// Um QR só para a arena inteira: abre a página da arena. Ao imprimir, só a folha aparece.
export async function QrDaArena({ arena, slug }: { arena: string; slug: string | null }) {
  const appUrl = process.env.APP_URL?.trim();
  const titulo = (
    <h2 id="titulo-qr" className="nao-imprimir">
      QR da arena
    </h2>
  );

  if (!appUrl || !slug) {
    return (
      <section className="secao secao-qr" aria-labelledby="titulo-qr">
        {titulo}
        <p role="alert">Configure APP_URL para gerar o QR.</p>
      </section>
    );
  }

  const url = urlDaArena(appUrl, slug);
  // Saída da biblioteca para uma URL montada aqui (não é texto do usuário
  // solto): por isso é seguro inserir o SVG como HTML.
  const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 2 });

  return (
    <section className="secao secao-qr" aria-labelledby="titulo-qr">
      {titulo}
      <p className="nao-imprimir">
        <ImprimirQr />
      </p>
      <div className="folha-qr">
        <p className="folha-quadra">{arena}</p>
        <h3>Quadra com gravação de vídeo</h3>
        <p>
          Aperte o botão da quadra para salvar os últimos 30 segundos. Aponte a câmera do celular para o
          código, entre ou crie sua conta e veja os seus lances.
        </p>
        <div
          className="qr-codigo"
          role="img"
          aria-label={`QR code que abre ${url}`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="folha-url">{url}</p>
        {/* Papel branco: a assinatura de fundo claro, sem nada escrito ao lado. */}
        <div className="folha-marca">
          <AssinaturaStrukti fundo="claro" altura={32} />
        </div>
      </div>
    </section>
  );
}
