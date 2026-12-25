import type { NextConfig } from "next";

const config: NextConfig = {
  // Fotos do painel: até 2 MB cada, mais o resto do formulário.
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  // Cabeçalhos de segurança em todas as rotas. same-origin evita que a URL
  // da área do aluno (/a/<slug>, com o slug da arena e o id da reserva) vaze
  // para terceiros, inclusive para o R2 ao carregar o vídeo. no-referrer não
  // serve: o navegador manda "Origin: null" no envio sem JavaScript (ou antes
  // de ele carregar), e o Next responde 500 em todo formulário.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      // O link do e-mail leva o token no endereço: daqui sai só a origem do site,
      // nunca o endereço, nem em pedidos ao próprio site. A última regra ganha.
      {
        source: "/redefinir-senha",
        headers: [{ key: "Referrer-Policy", value: "strict-origin" }],
      },
    ];
  },
};

export default config;
