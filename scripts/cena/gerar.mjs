// Gera as imagens da abertura da home em public/cena. Só para quem desenvolve:
//   node scripts/cena/gerar.mjs            (todas)
//   node scripts/cena/gerar.mjs padel      (uma quadra)
// Usa o Chrome instalado (CHROME_PATH muda o caminho), o esbuild e o sharp, que
// já vêm com as dependências do projeto.
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import sharp from "sharp";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const SAIDA = join(RAIZ, "public", "cena");
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TAMANHO = { larga: [2200, 1000], alta: [1080, 858] };
// Máscaras do que passa na frente da bola: só a transparência importa.
const MASCARA = { larga: 1320, alta: 780 };

const pedidos = process.argv.slice(2);
const tipos = pedidos.length > 0 ? pedidos : ["society", "beach", "volei", "padel"];

const { outputFiles } = await build({
  stdin: {
    contents: `import { camadas } from "./scripts/cena/desenho.mjs";
      const [tipo, formato] = location.hash.slice(1).split("-");
      const [W, H] = ${JSON.stringify(TAMANHO)}[formato];
      const c = camadas(tipo, formato, W, H);
      for (const nome of Object.keys(c)) {
        const png = await new Promise((ok) => c[nome].toBlob(ok, "image/png"));
        await fetch("/" + tipo + "-" + formato + "-" + nome, { method: "POST", body: png });
      }`,
    resolveDir: RAIZ,
  },
  bundle: true, write: false, format: "esm", target: "chrome120",
});
const js = outputFiles[0].text;

async function salvar(nome, png) {
  const [tipo, formato, camada] = nome.split("-");
  const arquivo = (sufixo, ext) => join(SAIDA, `${tipo}-${formato}${sufixo}.${ext}`);
  // O grão da areia some com a compressão das outras.
  const areia = tipo === "beach" || tipo === "volei";
  if (camada === "parada") {
    const larguras = formato === "larga" ? [["", 1408], ["-2x", 2200]] : [["", 1080]];
    for (const [sufixo, w] of larguras) {
      const img = sharp(png).resize(w).removeAlpha();
      await img.clone().avif({ quality: areia ? 64 : 54, effort: 6 }).toFile(arquivo(sufixo, "avif"));
      if (sufixo === "") await img.clone().webp({ quality: areia ? 80 : 72, effort: 6 }).toFile(arquivo(sufixo, "webp"));
    }
    return;
  }
  const w = camada === "luz" ? Math.round(MASCARA[formato] / 3) : MASCARA[formato];
  await sharp(png).resize(w).webp({ quality: camada === "luz" ? 60 : 1, alphaQuality: camada === "luz" ? 60 : 80, effort: 6 })
    .toFile(arquivo(`-${camada}`, "webp"));
}

async function gerar(tipo, formato) {
  const perfil = await mkdtemp(join(tmpdir(), "cena-"));
  let faltam = 4;
  let pronto;
  let falhou;
  const fim = new Promise((ok, erro) => { pronto = ok; falhou = erro; });
  const servidor = createServer((req, res) => {
    if (req.method !== "POST") {
      const script = req.url === "/cena.js";
      res.writeHead(200, { "content-type": script ? "text/javascript" : "text/html" });
      return res.end(script ? js : '<!doctype html><script type="module" src="/cena.js"></script>');
    }
    const partes = [];
    req.on("data", (p) => partes.push(p));
    req.on("end", () => {
      res.end();
      salvar(req.url.slice(1), Buffer.concat(partes)).then(() => { if (--faltam === 0) pronto(); }, falhou);
    });
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${servidor.address().port}/#${tipo}-${formato}`;
  const chrome = spawn(CHROME, ["--headless=new", "--no-first-run", "--disable-gpu", `--user-data-dir=${perfil}`, url], { stdio: "ignore" });
  const saiu = new Promise((ok) => chrome.once("exit", ok));
  const limite = setTimeout(() => falhou(new Error(`${tipo}-${formato}: passou de 90 s`)), 90_000);
  try {
    await fim;
    console.log(`${tipo}-${formato} ok`);
  } finally {
    clearTimeout(limite);
    chrome.kill();
    await saiu;
    servidor.close();
    // No Windows o Chrome ainda segura o perfil por um instante.
    await rm(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {});
  }
}

await mkdir(SAIDA, { recursive: true });
for (const tipo of tipos) await Promise.all([gerar(tipo, "larga"), gerar(tipo, "alta")]);
