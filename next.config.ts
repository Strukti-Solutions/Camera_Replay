import type { NextConfig } from "next";

const config: NextConfig = {
  // Fotos do painel: até 2 MB cada, mais o resto do formulário.
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  // Cabeçalhos de segurança em todas as rotas. no-referrer evita que a URL
  // da área do aluno (/a/<slug>, com o slug da arena e o id da reserva) vaze
  // para terceiros, inclusive para o R2 ao carregar o vídeo.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      // No painel, same-origin: outro site continua sem receber o endereço, e os
      // formulários funcionam sem JavaScript. Com no-referrer o navegador manda
      // "Origin: null" nesse envio, e o Next responde 500. A última regra ganha.
      {
        source: "/painel/:path*",
        headers: [{ key: "Referrer-Policy", value: "same-origin" }],
      },
    ];
  },
};

export default config;
