# Painel do dono na linguagem da home Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refazer a área do dono (`/painel`) na linguagem da home do jogador, abrindo numa Agenda que mostra as quadras lado a lado, sem mudar regra de reserva, banco ou API.

**Architecture:** As regras ficam em funções puras (`.ts`, sem React nem banco, sempre recebendo `agora`), testadas com relógio fixo. As páginas são montadas no servidor a partir da URL e funcionam sem JavaScript; no navegador rodam só o quadro com a barra, a semana da quadra, as fotos e os lances, com as mesmas funções puras. O visual fica em `app/painel/painel.css`, só com classes `pn-*`, para não alcançar as outras telas.

**Tech Stack:** Next.js 15.5 (App Router, server actions), React 19.3, TypeScript 5.9, Postgres (`pg`), Vitest 5 com PGlite, CSS puro, R2. Nenhuma dependência nova.

**Spec:** `docs/superpowers/specs/2026-12-24-painel-dono-design.md` (aprovado em 25/12/2026)

**Desenho:** [Replay: novo painel do dono](https://claude.ai/artifact/GyyePgujPFGbt7ps7isNBf), arquivos `project/replay.css` (estilo) e `project/Main.dc.html` (marcação). O desenho manda na aparência; o spec manda nas regras e nos textos.

## As etapas (para o dono do projeto)

| Etapa | O que fica pronto | Tarefas |
|---|---|---|
| 1. Casca | O painel abre na Agenda (a de hoje, já com a faixa escura em cima), menu embaixo no celular, links antigos e e-mails funcionando | 1 a 3 |
| 2. Agenda | O quadro com as quadras lado a lado, "Agora", a barra de cancelar e bloquear, a busca | 4 a 10 |
| 3. Quadras | As quadras vistas de cima, com a luz da câmera. O QR passa para a Arena | 11 |
| 4. Uma quadra | A semana inteira de horários e preços, fotos, lances com capa | 12 a 16 |
| 5. Arena | Endereço com o mapa ao lado, QR e fotos. Conferência final de tudo | 17 e 18 |

Cada etapa tem a sua branch, para no fim, e só sobe e vai ao ar com o ok do dono do projeto.

### Escolhas feitas ao escrever o plano (conferir)

1. No endereço da Agenda, o dia some quando é hoje. Assim a página aberta à noite passa sozinha para o dia novo depois da meia-noite, e a escolha não vai junto.
2. Horário vago em andamento também conta para abrir em "Agora".
3. Abrir ou fechar o mês limpa só a escolha, como já vale para quadra e período. Trocar de quadra volta à página 1 da busca.
4. "Novo horário" sugere até 5 horas a partir do primeiro vão livre. Sem vão de 1 hora, os campos vêm vazios. Se o primeiro horário do dia tem duração fora da lista (1h40, por exemplo), sugere 1 hora.
5. Com mais de 48 livres no dia, o link diz "Escolher os 48 primeiros livres do dia".
6. Nomes de quadra em ordem natural: Campo 2 vem antes de Campo 10.
7. Ao pedir para cancelar, o foco vai para a pergunta, não para o campo: o teclado do celular não abre sozinho por cima dela.
8. O envio de fotos sai de `FotosDoDono` para um arquivo comum, sem mudar nada na tela do `/admin`.
9. Duas diferenças do desenho, para seguir o spec: no celular o bloco mostra o horário quando ele cabe (num jogo de 1h30, por exemplo), e a barra sempre mostra a quadra, também ao cancelar e ao editar um horário.

## Global Constraints

- pt-BR, WCAG AA, celular primeiro, sem Tailwind e sem bibliotecas de UI novas. Textos do spec entram letra por letra.
- Nenhuma tabela, coluna, API ou regra de reserva nova. A área do jogador, o `/admin` e o worker não mudam de aparência nem de comportamento.
- Sem JavaScript continuam funcionando: ver a agenda, trocar dia, período e quadra, buscar, cancelar, bloquear, desbloquear, salvar quadra e arena, mexer nas fotos, assistir e apagar lances. Criar e editar horários continua precisando de JavaScript.
- Cada página e cada ação chama `exigirSessao()` e usa só o `arenaId` dela; id de outra arena é tratado como inexistente; a volta de uma ação passa por `voltaSegura`; do jogador, só o nome aparece, e ele nunca entra em aviso que vem pela URL.
- Alvos de toque: 48 px nos botões que fazem algo, nos campos e na barra de baixo; no mínimo 44 px em dias, períodos, quadras e blocos.
- Cortes: celular até 55,99rem; computador a partir de 56rem; até 68,99rem a coluna das quadras tem 12,75rem e os botões de quadra perdem a miniatura. Conteúdo até 74,5rem.
- Nenhuma frase usa artigo antes do nome da quadra. Tudo no horário de Brasília.
- **Estilo:** tudo em `app/painel/painel.css`. A classe `.x` do desenho vira `.pn-x`; variáveis (`--de`, `--tam`) e `id` ficam sem prefixo. Classe sempre escrita inteira no código, nunca montada com `${}`. O tema escuro muda só variáveis, nos dois blocos de `.pn-casca`. Cores, sombras e raios que já existem vêm dos tokens do `globals.css`, e as peças comuns também, sem cópia `pn-`: `.botao*`, `.campo`, `.miolo-largo`, `.so-leitor`, `.erro-form`, `.ok-form`. O desenho mora numa prancheta: `@container rp` vira `@media`, `cqi` e `cqw` viram `vw`. Transição só ao abrir a barra e o painel lateral, de até 200 ms, desligada com movimento reduzido.
- **Next:** nenhum `loading.tsx` nem `<Suspense>` no painel (sem JavaScript a tela pararia no carregando). Nenhum `new Date()` em componente que roda no navegador: o servidor manda o texto pronto. Links de dia, quadra, período e mês: `<Link scroll={false} prefetch={false}>` com `aria-current="true"` no escolhido.
- Arquivo que roda no navegador só importa **tipos** de `app/lib/reservas.ts`, `painel.ts` e `horarios-quadra.ts` (eles puxam o banco). `disponibilidade.ts`, `horarios.ts` e `precos.ts` são livres.
- Testes novos usam `agora` fixo; quando o código lê o relógio, usam dias à frente de hoje.
- Cada agente mexe só na própria pasta. Commits em Conventional Commits, `git add` explícito, com a linha `Co-Authored-By`. Push, PR e publicação só com o ok do dono do projeto.

## Review Focus

1. **A meia-noite com a página aberta.** A URL sem `dia` passa a ser o dia novo e os horários escolhidos ontem não viram bloqueio de hoje; às 23h30, "Agora" mostra das 23h às 24h. Testes nas tarefas 6, 7 e 9.
2. **Horários da quadra mudados depois da reserva.** A reserva aparece onde foi feita e nenhum horário livre fica por cima dela. Teste na tarefa 6.
3. **`livres` da URL com quadra de outra arena, horário repetido, já tomado ou mais de 48.** O que não vale sai da escolha, sem erro. Testes na tarefa 9.
4. **Nomes estranhos:** 60 letras sem espaço, aspas, `%`, `_`, emoji. Não quebram o bloco, a busca nem a volta depois de uma ação. Testes na tarefa 7; tela nas tarefas 8 e 10.
5. **Ação sobre algo que já mudou** (reserva cancelada pelo jogador, começada, horário tomado). A barra continua aberta com o texto escrito e nunca finge sucesso. Testes na tarefa 9.

## Antes de começar

- [ ] PR 6 na `main` (sem ele a suíte falha por datas vencidas). `git fetch origin`.
- [ ] Uma branch por etapa, em worktree próprio, a partir de `origin/main` já com a etapa anterior: `feat/painel-dono-1-casca`, `-2-agenda`, `-3-quadras`, `-4-quadra`, `-5-arena`. O checkout principal tem trabalho não commitado do dono do projeto (`app/lib/r2.ts`, `worker/`): não encostar nele.
- [ ] No worktree: `npm ci`, copiar o `.env.local` (nunca vai para o git), `npm test` e `npm run typecheck` verdes antes da primeira mudança.
- [ ] Baixar os dois arquivos do desenho para uma pasta fora do git e passar o caminho a cada executor.
- [ ] Primeiro commit da etapa 1: este plano e o spec, copiados do checkout principal, onde estão sem commit. `docs(painel): spec e plano do painel do dono`.

**Fim de cada etapa:** `npm test`, `npm run typecheck` e `npm run build` (sem `next dev` aberto na mesma pasta), leitura da branch inteira pelo agente `revisao`, tela mostrada ao dono do projeto, e pausa.

## Como conferir na tela

- **Banco:** o local de `../Camera_Replay-e2e` (veja o `LEIA-ME.md` de lá). Nesta máquina o Windows reserva a porta 55432; use 15432. Antes de subir o servidor, confirme que o `DATABASE_URL` do worktree aponta para `127.0.0.1`: nunca contra a produção.
- **Servidor:** `npx next dev -p 3001` no worktree.
- **Hora do dia:** as telas precisam ser vistas às 8h20, 17h40, 19h20 e 21h30. Guarde o arquivo abaixo fora do git, num caminho sem espaços, e suba o servidor com `NODE_OPTIONS="--require <caminho>/relogio.cjs" RELOGIO=19:20` na frente. Provado com o `next dev` 15.5.26 numa página de teste. O `now()` do banco não muda: é ele que conta o "no ar", e os textos de "vista há…" se conferem sem `RELOGIO`.

```js
const Real = Date, relogio = Real.now;
const hoje = new Real(relogio() - 3 * 3600e3).toISOString().slice(0, 10);
const desvio = Real.parse(`${hoje}T${process.env.RELOGIO}:00-03:00`) - relogio();
Real.now = () => relogio() + desvio;
globalThis.Date = new Proxy(Real, { // Proxy, não subclasse: o Next copia o Date, e a subclasse perderia Date.parse
  construct: (D, a, alvo) => Reflect.construct(D, a.length ? a : [D.now()], alvo),
  apply: (D) => new D(D.now()).toString(),
});
```

- **Dados:** um script fora do git, no modelo de `../Camera_Replay-e2e/semear.ts`, que recusa host diferente de `127.0.0.1` e cria três arenas: com 1, 3 e 10 quadras; horários de 30, 60 e 90 minutos no mesmo dia; na de 3, uma câmera no ar, uma sem sinal e uma sem botão ativo; reservas online e na arena, uma em andamento em cada hora de conferência e uma das 18h às 19h30; bloqueio, cancelada, "Conta apagada"; um jogador e uma quadra com 60 letras sem espaço, um jogador com emoji e aspas. "No ar" vale 60 segundos: rode `update cameras set visto_em = now()` na câmera boa logo antes de olhar.
- **Larguras:** 375, 390×664, 768, 1024, 1280 e 1920, nos dois temas. Em todas, `document.documentElement.scrollWidth <= innerWidth`.
- **Primeira tela (390×664, com aviso de câmera):** `Math.min(...[...document.querySelectorAll(".pn-bloco")].map((b) => b.getBoundingClientRect().top))` dá no máximo 460, e o nome de quem joga agora e o do próximo horário aparecem sem rolar.
- **Sem JavaScript:** a opção "Disable JavaScript" do navegador, ou um contexto do Playwright com `javaScriptEnabled: false` instalado fora do projeto.

## Mapa de arquivos

| Arquivo | Responsabilidade | Tarefa |
|---|---|---|
| `app/painel/page.tsx` | Agenda: lê a URL, consulta e monta | 1, 8, 9, 10 |
| `app/painel/reservas/{page.tsx,caminho.ts}` | Leva o endereço antigo para o novo | 1 |
| `app/painel/{layout,navegacao,menu-de-baixo,abertura}.tsx`, `secoes.ts`, `painel.css` | Casca comum das quatro telas | 3 |
| `app/painel/{textos,cameras}.ts` | Formatos de hora, dia e valor; estados da câmera | 4, 13 |
| `app/painel/agenda/{quadro,dias,url,escolha,busca,mensagens}.ts` | Regras da Agenda, sem React nem banco | 6, 7, 9, 10 |
| `app/painel/agenda/{filtros,quadro-do-dia,agenda-viva,barra,resultado,recarrega}.tsx`, `actions.ts` | Partes da tela da Agenda e as três ações | 8, 9, 10 |
| `app/painel/{cena-parada,toque}.tsx`, `app/componentes/cena/posicoes.ts` | Quadra à noite parada; aviso de toque recebido | 8 |
| `app/painel/quadras/{page,planta}.tsx`, `textos.ts` | Quadras vistas de cima | 11 |
| `app/painel/quadras/[id]/{page,horarios,precos,lances}.tsx`, `{semana,lance}.ts` | Uma quadra | 13 a 16 |
| `app/painel/{lateral,confirmar}.tsx`, `app/painel/fotos/{galeria.tsx,envio.ts,acoes.ts}` | Painel lateral, confirmação e galeria | 14, 15 |
| `app/painel/arena/{page,formulario,qr}.tsx`, `actions.ts` | Arena e QR | 11, 17 |
| `app/lib/{horarios-quadra,painel,avisos-email}.ts` | Uma consulta nova, a capa do lance e o link dos e-mails | 2, 5, 12 |

---

## Etapa 1: Casca

### Task 1: Caminhos novos

**Agente:** `web`

**Files:**
- Move (`git mv`): `app/painel/page.tsx` → `app/painel/quadras/page.tsx`; `app/painel/reservas/page.tsx` → `app/painel/page.tsx`; `app/painel/reservas/{apresentacao.ts,actions.ts,formularios.tsx}` → `app/painel/agenda/`
- Create: `app/painel/reservas/page.tsx`, `app/painel/reservas/caminho.ts`
- Modify: `app/painel/agenda/apresentacao.ts:240-260`, `app/painel/navegacao.tsx:8-12`, `app/componentes/voltar.tsx`, `app/painel/quadras/[id]/page.tsx:53`, `app/painel/quadras/[id]/actions.ts:39,66`, `app/painel/fotos/actions.ts:24`, `app/admin/arenas/[id]/actions.ts:44`, `app/admin/arenas/[id]/fotos-actions.ts:34`
- Test: Create `tests/painel-caminhos.test.ts`; Modify `tests/painel-reservas-apresentacao.test.ts:27,233-268`, `tests/estilos-painel.test.ts:6`, `tests/voltar-telas.test.ts:7`

**Interfaces:**
- Produces: `caminhoDaAgenda(params: Record<string, string | string[] | undefined>): string`; `LinkVoltar({ href, texto }: { href: string; texto?: string })`, com `texto` valendo "Voltar" quando falta.

- [ ] **Step 1: Teste que falha**

```ts
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { caminhoDaAgenda } from "@/app/painel/reservas/caminho";

test("o endereço antigo leva para a Agenda com os mesmos parâmetros", () => {
  expect(caminhoDaAgenda({})).toBe("/painel");
  expect(caminhoDaAgenda({ dia: "2026-12-30", quadra: "abc" })).toBe("/painel?dia=2026-12-30&quadra=abc");
  expect(caminhoDaAgenda({ dia: ["2026-12-30", "2026-12-31"], busca: "Ana Sá", mes: undefined })).toBe("/painel?dia=2026-12-30&dia=2026-12-31&busca=Ana+S%C3%A1");
});

test.each(["app/painel/quadras/[id]/actions.ts", "app/painel/fotos/actions.ts", "app/admin/arenas/[id]/actions.ts", "app/admin/arenas/[id]/fotos-actions.ts"])("%s recarrega também a lista de quadras", (arquivo) => {
  const texto = readFileSync(arquivo, "utf8"), vezes = (caminho: string) => texto.split(`revalidatePath("${caminho}")`).length - 1;
  expect(vezes("/painel")).toBeGreaterThan(0);
  expect(vezes("/painel/quadras")).toBe(vezes("/painel"));
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/painel-caminhos.test.ts` → FAIL: não encontra `@/app/painel/reservas/caminho`.
- [ ] **Step 3: Mover e ligar.** Em `reservas/page.tsx`: `await exigirSessao()` e `redirect(caminhoDaAgenda(await searchParams))`. `hrefAgenda` monta `/painel?…`; `VOLTA` vira `/^\/painel(\?[A-Za-z0-9=&%._*+-]*)?$/` e o resto cai em `/painel`. Ao lado de cada `revalidatePath("/painel")`, um `revalidatePath("/painel/quadras")`. Menu na ordem Agenda (`/painel`, ativa só nesse caminho), Quadras (`/painel/quadras`, e também a página de uma quadra), Arena. Na quadra, `<LinkVoltar href="/painel/quadras" texto="Quadras" />`. Título das páginas e `h1`: "Agenda" e "Quadras".
- [ ] **Step 4: Ajustar os testes antigos.** `painel-reservas-apresentacao`: import de `../app/painel/agenda/apresentacao`, todo `/painel/reservas` esperado vira `/painel`, e entra `expect(voltaSegura("/painel/reservas?dia=2026-10-26")).toBe("/painel")`. `estilos-painel`: lê `app/painel/page.tsx`. `voltar-telas`: `app/painel/quadras/page.tsx` entra em `EXCECOES`.
- [ ] **Step 5: Rodar.** `npx vitest run tests/painel-caminhos.test.ts tests/painel-reservas-apresentacao.test.ts tests/estilos-painel.test.ts tests/voltar-telas.test.ts tests/use-server.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 6: Conferir na tela.** Entrar pelo login cai na Agenda; `/painel/reservas?dia=<amanhã>` termina em `/painel?dia=<amanhã>`, no mesmo dia; cancelar e bloquear voltam para a Agenda.
- [ ] **Step 7: Commit** `feat(painel): agenda em /painel e quadras em /painel/quadras`

### Task 2: Link da agenda nos e-mails

**Agente:** `backend`

**Files:**
- Modify: `app/lib/avisos-email.ts:115,168`
- Test: Modify `tests/avisos-email.test.ts:65`, `tests/avisos-pagamento.test.ts` (último teste)

- [ ] **Step 1: Testes que falham.** Nos dois arquivos, sobre o e-mail do dono (no segundo é linha nova):

```ts
expect(dono.texto).toContain(`${APP}/painel?dia=2026-11-10`);
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/avisos-email.test.ts tests/avisos-pagamento.test.ts` → 2 FAIL, com `/painel/reservas?dia=` no texto recebido.
- [ ] **Step 3: Trocar** `/painel/reservas?dia=` por `/painel?dia=` nas duas linhas.
- [ ] **Step 4: Rodar** o mesmo comando → PASS.
- [ ] **Step 5: Commit** `feat(avisos): e-mails do dono abrem a agenda nova`

### Task 3: Topo, menu de baixo e faixa escura

**Agente:** `web`

**Files:**
- Create: `app/painel/secoes.ts`, `app/painel/menu-de-baixo.tsx`, `app/painel/abertura.tsx`, `app/painel/painel.css`
- Modify: `app/painel/layout.tsx`, `app/painel/navegacao.tsx`, as quatro páginas de `app/painel`, `app/home.css:45-74,554-558`, `app/globals.css:2829` e o fim
- Test: Create `tests/painel-secoes.test.ts`; Modify `tests/estilos-painel.test.ts`

**Interfaces:**
- Produces: `type Secao = "agenda" | "quadras" | "arena"`; `SECOES: { id: Secao; href: string; nome: string }[]`; `secaoAtiva(caminho: string): Secao`; `Abertura({ titulo, voltar, cena, children }: { titulo: string; voltar?: ReactNode; cena?: ReactNode; children?: ReactNode })`, que desenha o `h1`; a classe `.pn-casca` em volta do painel; `--abas-altura`: `calc(3.75rem + env(safe-area-inset-bottom))` no celular, `0px` no computador.

- [ ] **Step 1: Antes.** Capturar `/`, `/a/<arena>`, `/minhas-reservas` e `/admin` a 390 e 1280, nos dois temas.
- [ ] **Step 2: Testes que falham.** `tests/painel-secoes.test.ts`:

```ts
import { expect, test } from "vitest";
import { secaoAtiva, SECOES } from "@/app/painel/secoes";

test("menu na ordem certa, e a página de uma quadra conta como Quadras", () => {
  expect(SECOES.map((s) => `${s.nome} ${s.href}`)).toEqual(["Agenda /painel", "Quadras /painel/quadras", "Arena /painel/arena"]);
  expect(["/painel", "/painel/quadras", "/painel/quadras/abc", "/painel/arena"].map(secaoAtiva)).toEqual(["agenda", "quadras", "quadras", "arena"]);
});
```

E em `tests/estilos-painel.test.ts`, junto do teste que já existe:

```ts
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const CSS = readFileSync("app/painel/painel.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const TELAS = (readdirSync("app/painel", { recursive: true }) as string[]).filter((a) => a.endsWith(".tsx")).map((a) => readFileSync(join("app/painel", a), "utf8")).join("\n");

test("toda classe pn-* das telas tem estilo em painel.css", () => {
  const usadas = [...new Set(TELAS.match(/\bpn-[a-z0-9-]+/g) ?? [])];
  expect(usadas).toContain("pn-casca");
  expect(usadas.filter((c) => !new RegExp(`\\.${c}(?![\\w-])`).test(CSS))).toEqual([]);
});

test("painel.css não alcança nenhuma outra tela: todo seletor passa por uma classe pn-*", () => {
  const regras = CSS.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const seletores = [...regras.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith("@"));
  expect(seletores.flatMap((s) => s.split(/,(?![^(]*\))/)).filter((s) => !s.includes(".pn-"))).toEqual([]);
});

test("tema escuro automático e escolhido têm as mesmas variáveis", () => {
  const limpo = (r: RegExp) => r.exec(CSS)?.[1].replace(/\s+/g, " ").trim();
  const automatico = limpo(/@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-tema="claro"\]\) \.pn-casca \{([^}]*)\}/);
  expect(automatico).toContain("--");
  expect(limpo(/:root\[data-tema="escuro"\] \.pn-casca \{([^}]*)\}/)).toBe(automatico);
});
```

- [ ] **Step 3: Rodar.** `npx vitest run tests/painel-secoes.test.ts tests/estilos-painel.test.ts` → FAIL: faltam `secoes.ts` e `painel.css`.
- [ ] **Step 4: Menus.** `navegacao.tsx` usa `SECOES` e `secaoAtiva` (some no celular). `menu-de-baixo.tsx`: `<nav aria-label="Painel" className="pn-menu nao-imprimir">` fixo embaixo, ícone e nome (os três ícones estão no fim do desenho, em `nav.abas`), `aria-current="page"`; some no computador.
- [ ] **Step 5: Layout.** `<div className="pn-casca">` com `<Topo fixo sobre rotulo={sessao.arenaNome}>`, as páginas e `<MenuDeBaixo />`; importa `./painel.css` e exporta `viewport: Viewport = { themeColor: "#08121d", viewportFit: "cover", interactiveWidget: "resizes-content" }`. A casca é uma coluna com altura mínima de `100dvh`, `padding-bottom: var(--abas-altura)` e `--largura-larga: 74.5rem`, como a `.home`; `html:has(.pn-casca)` ganha `scroll-padding-bottom` da altura do menu, como o topo fixo já faz em cima. No celular somem do topo o nome da arena, o menu e "Sair"; "Sair da conta" (`sairAction`) entra no fim da Arena, só no celular.
- [ ] **Step 6: Estilos compartilhados, sem mudar valores.** Vão de `app/home.css` para o fim do `globals.css`: a regra `.topo-sobre`, o `@supports (animation-timeline: scroll())` dela, `@keyframes topo-escurece` e a regra base `.qh-miniatura` (554-558; as de `.home-chips` e `.qh-quem` ficam). `.hr-sombra`: `z-index` de 50 para 400, acima do topo fixo (300) e abaixo do mapa em tela cheia (1000).
- [ ] **Step 7: Faixa escura.** `Abertura` nas quatro telas, com `nao-imprimir`, os títulos de hoje e fundo `#08121d` nos dois temas; o conteúdo atual segue embaixo. Medidas: parte "Abertura" do `replay.css`.
- [ ] **Step 8: Rodar** o comando do Step 3, `npx vitest run tests/tema.test.ts tests/topo.test.ts tests/voltar-telas.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 9: Conferir na tela.** As capturas do Step 1 não mudaram. No painel: menu de baixo com 48 px ou mais por item, sem cobrir o fim da página; topo transparente que escurece ao rolar; só com o teclado, o foco nunca fica atrás das barras; "Novo horário" abre por cima do topo; imprimir o QR não leva menu nem faixa.
- [ ] **Step 10: Commit** `feat(painel): topo da home, menu de baixo no celular e faixa escura`

---

## Etapa 2: Agenda

### Task 4: Formatos e estados da câmera

**Agente:** `web`

**Files:**
- Create: `app/painel/textos.ts`, `app/painel/cameras.ts`
- Test: Create `tests/painel-textos.test.ts`, `tests/painel-cameras.test.ts`

**Interfaces:**
- Consumes: `diaDaSemana`, `hojeLocal`, `partesDoInstante` (`app/lib/disponibilidade.ts`); `textoMinutos` (`app/lib/horarios.ts`); `textoDeCentavos` (`app/lib/precos.ts`).
- Produces, em `textos.ts` (`Trecho = { inicio: number; fim: number }`, minutos desde 0h):
  - `textoValor(centavos: number): string`; `plural(n: number, um: string, varios: string): string`; `juntar(partes: string[]): string`; `comMaiuscula(s: string): string`; `mesEmTexto(mes: string): string` (`"2027-01"` → `"janeiro"`)
  - `intervaloAs(h: Trecho): string`; `dasAs(h: Trecho): string`; `diaNaFrase(dia: string, agora: Date): string`; `diaNaBarra(dia: string, agora: Date): string`; `momento(d: Date, agora: Date): string`; `desde(d: Date, agora: Date): string`
  - `aPartirDe(q: { aPartirDe: number | null; porHora: boolean }): string | null`
- Produces, em `cameras.ts`:
  - `type EstadoCamera = "sem-camera" | "no-ar" | "falta-botao" | "nunca-conectou" | "sem-sinal"`
  - `type QuadraComCamera = { id: string; nome: string; camera: { online: boolean; vistoEm: Date | null } | null; botoesAtivos: number }`
  - `estadoDaCamera(q: Pick<QuadraComCamera, "camera" | "botoesAtivos">): EstadoCamera`; `CAMERA_NA_AGENDA` e `CAMERA_POR_EXTENSO: Record<EstadoCamera, string>`
  - `camerasDaAbertura(quadras: QuadraComCamera[]): { noAr: string | null; parada: { texto: string; href: string } | null }` (`noAr` sempre leva a `/painel/quadras`)

- [ ] **Step 1: Testes que falham.** `tests/painel-textos.test.ts`:

```ts
import { expect, test } from "vitest";
import { aPartirDe, comMaiuscula, dasAs, desde, diaNaBarra, diaNaFrase, intervaloAs, juntar, mesEmTexto, momento, plural, textoValor } from "@/app/painel/textos";

const AGORA = new Date("2027-01-14T22:20:00Z"); // quinta, 14/1, 19h20 em Brasília

test("valor, plural, lista e intervalo", () => {
  expect([textoValor(22000), textoValor(22050), textoValor(2916000)]).toEqual(["R$ 220", "R$ 220,50", "R$ 29.160"]);
  expect([plural(1, "reserva", "reservas"), plural(16, "reserva", "reservas")]).toEqual(["1 reserva", "16 reservas"]);
  expect([mesEmTexto("2027-03"), comMaiuscula(mesEmTexto("2027-01"))]).toEqual(["março", "Janeiro"]);
  expect([juntar(["a"]), juntar(["a", "b"]), juntar(["a", "b", "c"])]).toEqual(["a", "a e b", "a, b e c"]);
  expect([intervaloAs({ inicio: 1080, fim: 1140 }), dasAs({ inicio: 1160, fim: 1440 }), dasAs({ inicio: 60, fim: 120 })]).toEqual(["18h às 19h", "das 19h20 às 24h", "da 1h às 2h"]);
  expect([aPartirDe({ aPartirDe: 14000, porHora: true }), aPartirDe({ aPartirDe: 21050, porHora: false }), aPartirDe({ aPartirDe: null, porHora: false })])
    .toEqual(["a partir de R$ 140/h", "a partir de R$ 210,50", null]);
});

test.each([
  ["2027-01-13", "ontem", "ontem"],
  ["2027-01-14", "hoje", "hoje"],
  ["2027-01-15", "amanhã", "amanhã"],
  ["2027-01-16", "no sábado", "sábado, 16 de janeiro"],
  ["2027-01-20", "na quarta", "quarta, 20 de janeiro"],
  ["2027-01-21", "em 21 de janeiro", "quinta, 21 de janeiro"],
  ["2027-01-12", "em 12 de janeiro", "terça, 12 de janeiro"],
])("dia %s na frase e na barra", (dia, frase, barra) => {
  expect([diaNaFrase(dia, AGORA), diaNaBarra(dia, AGORA)]).toEqual([frase, barra]);
});

test.each([
  ["2027-01-14T19:12:00Z", "Hoje às 16h12", "desde 16h12"],
  ["2027-01-14T04:05:00Z", "Hoje à 1h05", "desde 1h05"],
  ["2027-01-14T00:05:00Z", "Ontem às 21h05", "desde ontem às 21h05"],
  ["2027-01-10T12:10:00Z", "Em 10 de janeiro às 9h10", "desde 10 de janeiro às 9h10"],
])("momento %s", (iso, quando, sinal) => {
  expect([comMaiuscula(momento(new Date(iso), AGORA)), desde(new Date(iso), AGORA)]).toEqual([quando, sinal]);
});
```

`tests/painel-cameras.test.ts`:

```ts
import { expect, test } from "vitest";
import { camerasDaAbertura, CAMERA_NA_AGENDA, CAMERA_POR_EXTENSO, estadoDaCamera } from "@/app/painel/cameras";

const VISTO = new Date("2027-01-14T19:12:00Z"); // 16h12
const quadra = (nome: string, camera: { online: boolean; vistoEm: Date | null } | null, botoesAtivos = 1) => ({ id: nome, nome, camera, botoesAtivos });
const NO_AR = quadra("Campo 1", { online: true, vistoEm: VISTO });
const PARADA = quadra("Campo 2", { online: false, vistoEm: VISTO });
const SEM_BOTAO = quadra("Campo 3", { online: false, vistoEm: VISTO }, 0);
const NUNCA = quadra("Campo 4", { online: false, vistoEm: null });
const SEM_CAMERA = quadra("Padel 1", null, 0);

test("vale a primeira linha da tabela que servir", () => {
  const estados = [SEM_CAMERA, NO_AR, SEM_BOTAO, NUNCA, PARADA].map(estadoDaCamera);
  expect(estados).toEqual(["sem-camera", "no-ar", "falta-botao", "nunca-conectou", "sem-sinal"]);
  expect(estadoDaCamera({ ...NO_AR, botoesAtivos: 0 })).toBe("no-ar");
  expect(estados.map((e) => CAMERA_NA_AGENDA[e])).toEqual(["Sem câmera", "Câmera no ar", "Ainda não grava", "Ainda não grava", "Sem sinal"]);
  expect(estados.map((e) => CAMERA_POR_EXTENSO[e])).toEqual(["Sem câmera", "Câmera no ar", "Câmera instalada", "Câmera ainda não conectou", "Câmera sem sinal"]);
});

test("na abertura da Agenda, só câmera sem sinal vira aviso", () => {
  expect(camerasDaAbertura([SEM_BOTAO, NUNCA, SEM_CAMERA])).toEqual({ noAr: null, parada: null });
  expect(camerasDaAbertura([NO_AR])).toEqual({ noAr: "Câmera no ar", parada: null });
  expect(camerasDaAbertura([NO_AR, PARADA])).toEqual({ noAr: "1 câmera no ar", parada: { texto: "Campo 2 sem sinal", href: "/painel/quadras/Campo 2" } });
  expect(camerasDaAbertura([PARADA, PARADA]).parada).toEqual({ texto: "2 câmeras sem sinal", href: "/painel/quadras" });
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/painel-textos.test.ts tests/painel-cameras.test.ts` → FAIL: os dois arquivos não existem.
- [ ] **Step 3: Implementar.** Só a 1h é singular ("à 1h", "da 1h"). `textoDeCentavos` devolve espaço comum depois de "R$": quem impede a quebra é o CSS (`white-space: nowrap`).
- [ ] **Step 4: Rodar** o mesmo comando e `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(painel): formatos de dia, hora e valor e estados da câmera`

### Task 5: Horários de todas as quadras numa consulta

**Agente:** `backend`

**Files:**
- Modify: `app/lib/horarios-quadra.ts` (ao lado de `listarHorarios`)
- Test: Modify `tests/horarios-quadra.test.ts` (importar `vi` do vitest e `horariosDaArena`)

**Interfaces:**
- Produces: `horariosDaArena(db: Db, arenaId: string): Promise<Map<string, HorarioComId[]>>`: a chave é o id da quadra; cada lista vem na ordem de `listarHorarios`; quadra sem horário não entra; id inválido devolve mapa vazio sem consultar.

- [ ] **Step 1: Teste que falha**

```ts
test("horariosDaArena: todas as quadras numa consulta só, nada de outra arena", async () => {
  const db = await novoBanco();
  const { a, b, qa, qb } = await base(db), qa2 = await criarQuadra(db, a.id), vazia = await criarQuadra(db, a.id);
  await criarHorario(db, a.id, qa.id, h(3, 840, 900));
  await criarHorario(db, a.id, qa.id, h(3, 360, 420));
  await criarHorario(db, a.id, qa2.id, h(0, 600, 660));
  await criarHorario(db, b.id, qb.id, h(3, 360, 420));
  const consultas = vi.spyOn(db, "query");
  const mapa = await horariosDaArena(db, a.id);
  expect(consultas).toHaveBeenCalledTimes(1);
  expect([...mapa.keys()].sort()).toEqual([qa.id, qa2.id].sort());
  expect(mapa.get(qa.id)).toEqual(await listarHorarios(db, a.id, qa.id));
  expect([mapa.has(vazia.id), (await horariosDaArena(db, "' or 1=1 --")).size]).toEqual([false, 0]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/horarios-quadra.test.ts` → FAIL: `horariosDaArena` não é exportada.
- [ ] **Step 3: Implementar** com `COLUNAS`, `paraHorario` e `ehUuid`, que já existem no arquivo.
- [ ] **Step 4: Rodar** o mesmo comando → PASS.
- [ ] **Step 5: Commit** `feat(horarios): horários de todas as quadras da arena numa consulta`

### Task 6: Regras do quadro

**Agente:** `web`

**Files:**
- Create: `app/painel/agenda/quadro.ts`
- Test: Create `tests/agenda-quadro.test.ts`

**Interfaces:**
- Consumes: `textos.ts` (tarefa 4); tipo `ItemAgenda` de `app/lib/reservas.ts`; `HorarioComId` de `app/lib/horarios.ts`; `instanteDoMinuto`, `minutoDoFim`, `partesDoInstante`, `hojeLocal`, `diaDaSemana`.
- Produces:

```ts
type PeriodoAgenda = "agora" | "manha" | "tarde" | "noite"; type PeriodoDoDia = Exclude<PeriodoAgenda, "agora">;
type Tempo = "passado" | "andamento" | "futuro"; type Janela = { de: number; ate: number };
type QuadraAgenda = { id: string; nome: string; horarios: HorarioComId[] };
type Bloco = {
  chave: string; // id da reserva ou do bloqueio; no livre e no vago, "<id da quadra>.<início>-<fim>"
  tipo: "reserva" | "bloqueio" | "livre" | "vago"; quadraId: string; inicio: number; fim: number; tempo: Tempo;
  titulo: string; centavos: number; online: boolean; // titulo: nome, motivo, "21h" ou "Vago"
};
type Cancelada = { id: string; jogador: string; onde: string; motivo: string };
const NOME_PERIODO: Record<PeriodoAgenda, string>; const QUANDO: Record<PeriodoAgenda, string>; // "Noite", "à noite"
function emOrdemDeNome<T extends { nome: string }>(quadras: T[]): T[];
function minutoDeAgora(dia: string, agora: Date): number | null; // null quando o dia não é hoje
function periodoDoInicio(inicio: number): PeriodoDoDia;
function blocosDoDia(itens: ItemAgenda[], quadras: QuadraAgenda[], dia: string, agora: Date): Bloco[];
function janelaDoPeriodo(p: PeriodoAgenda, blocos: Bloco[], minuto: number | null): Janela;
function blocosDoPeriodo(p: PeriodoAgenda, blocos: Bloco[], minuto: number | null): Bloco[];
function reservasPorPeriodo(blocos: Bloco[]): Record<PeriodoDoDia, number>;
function periodoQueAbre(blocos: Bloco[], minuto: number | null): PeriodoAgenda;
function periodoMostrado(p: { periodo: PeriodoAgenda | null; reserva: string | null }, blocos: Bloco[], minuto: number | null): PeriodoAgenda;
function eixoDaAgenda(p: PeriodoAgenda, visiveis: Bloco[], janela: Janela): Janela;
function marcasDaRegua(eixo: Janela, minuto: number | null): number[];
function trecho(b: Bloco, eixo: Janela, minuto: number | null): { de: number; ate: number; cortado: boolean; feito: number }; // feito: de 0 a 1
function linhaEmSequencia(daLinha: Bloco[], eixo: Janela): boolean;
function alturaDaHora(visiveis: Bloco[], eixo: Janela): number; // px
function resumoDoQuadro(p: PeriodoAgenda, visiveis: Bloco[], passou: boolean): string;
function tituloDaAgenda(n: number, dia: string, agora: Date): string;
function textosDoBloco(b: Bloco, quadra: string): { horario: string; valor: string | null; nome: string };
function quemCancelou(i: ItemAgenda): string;
function canceladasDoDia(itens: ItemAgenda[]): Cancelada[];
```

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { instanteDoMinuto } from "@/app/lib/disponibilidade";
import type { ItemAgenda } from "@/app/lib/reservas";
import * as q from "@/app/painel/agenda/quadro";

const HOJE = "2027-01-14"; // quinta
const as = (minuto: number) => new Date(instanteDoMinuto(HOJE, minuto));
const AGORA = as(1160); // 19h20
type Slots = [number, number][];
const quadra = (id: string, slots: Slots = []) => ({ id, nome: id, horarios: slots.map(([inicio, fim]) => ({ id: `${id}${inicio}`, diaSemana: 4, inicio, fim, precoCentavos: 22000 })) });
const item = (quadraId: string, inicio: number, fim: number, mais: Partial<ItemAgenda> = {}): ItemAgenda => ({
  id: `${quadraId}-${inicio}`, tipo: "reserva", quadraId, quadra: quadraId, esporte: "Society", inicio: as(inicio), fim: as(fim), situacao: "confirmada", jogador: "Rafael Moura",
  totalCentavos: 22000, motivo: null, canceladaPor: null, motivoCancelamento: null, futura: inicio > 1160, pagamento: "online", ...mais,
});
const blocos = (itens: ItemAgenda[], slots: Slots = [], minuto = 1160) => q.blocosDoDia(itens, [quadra("Campo 1", slots)], HOJE, as(minuto));
const resumo = (bs: q.Bloco[]) => bs.map((b) => `${b.tipo} ${b.inicio}-${b.fim} ${b.tempo}`);
const horas = (de: number, ate: number): Slots => Array.from({ length: (ate - de) / 60 }, (_, i) => [de + i * 60, de + i * 60 + 60]);

test("blocos do dia: reserva, vago e livre; cancelada e outra quadra ficam fora", () => {
  const itens = [item("Campo 1", 1080, 1140), item("Campo 1", 1200, 1260, { situacao: "cancelada" }), item("Outra", 1200, 1260)];
  expect(resumo(blocos(itens, [[1020, 1080], [1080, 1140], [1140, 1200], [1200, 1260], [1380, 1440]])))
    .toEqual(["vago 1020-1080 passado", "reserva 1080-1140 passado", "vago 1140-1200 andamento", "livre 1200-1260 futuro", "livre 1380-1440 futuro"]);
});

test("dia que passou mostra só o que aconteceu", () => {
  const amanha = new Date(AGORA.getTime() + 86_400_000);
  expect(resumo(q.blocosDoDia([item("Campo 1", 1080, 1140)], [quadra("Campo 1", [[1140, 1200]])], HOJE, amanha))).toEqual(["reserva 1080-1140 passado"]);
});

test("reserva feita nos horários antigos não sobrepõe os de agora", () => {
  expect(resumo(blocos([item("Campo 1", 1230, 1290)], [[1200, 1260], [1260, 1320], [1320, 1380]]))).toEqual(["reserva 1230-1290 futuro", "livre 1320-1380 futuro"]);
});

test.each<[string, number, Slots, number, number]>([
  ["8h20", 500, [], 480, 840],
  ["17h40", 1060, [], 1020, 1380],
  ["19h20", 1160, [], 1140, 1440],
  ["19h20, com jogo das 18h às 19h30", 1160, [[1080, 1170]], 1110, 1440],
  ["23h30", 1410, [], 1380, 1440],
])("Agora às %s", (_, minuto, jogos, de, ate) => {
  expect(q.janelaDoPeriodo("agora", blocos(jogos.map(([a, b]) => item("Campo 1", a, b)), [], minuto), minuto)).toEqual({ de, ate });
});

test.each<[string, number, Slots, q.PeriodoAgenda]>([
  ["19h20, com livres à noite", 1160, horas(960, 1380), "agora"],
  ["19h20, só um vago em andamento", 1160, [[1140, 1200]], "agora"],
  ["8h20, primeiro horário às 16h", 500, horas(960, 1380), "tarde"],
  ["23h, só teve manhã", 1380, horas(480, 720), "manha"],
  ["19h20, dia sem nada", 1160, [], "noite"],
])("hoje abre certo: %s", (_, minuto, slots, esperado) => {
  expect(q.periodoQueAbre(blocos([], slots, minuto), minuto)).toBe(esperado);
});

test("outro dia abre em noite, tarde ou manhã; com reserva na URL, no período dela", () => {
  const vespera = (slots: Slots) => q.blocosDoDia([], [quadra("Campo 1", slots)], HOJE, new Date(AGORA.getTime() - 86_400_000));
  expect([horas(840, 1200), horas(480, 960), horas(480, 720), []].map((s) => q.periodoQueAbre(vespera(s), null))).toEqual(["noite", "tarde", "manha", "noite"]);
  const dia = blocos([item("Campo 1", 840, 900)], horas(1200, 1320));
  const mostra = (periodo: q.PeriodoAgenda | null, reserva: string | null) => q.periodoMostrado({ periodo, reserva }, dia, 1160);
  expect([mostra(null, "Campo 1-840"), mostra("noite", "Campo 1-840"), mostra(null, "de outra arena"), mostra(null, null)]).toEqual(["tarde", "noite", "agora", "agora"]);
});

test("item que passa da virada aparece nos dois períodos e conta em um", () => {
  const b = blocos([item("Campo 1", 1050, 1140)], [], 600);
  expect([q.blocosDoPeriodo("tarde", b, 600).length, q.blocosDoPeriodo("noite", b, 600).length]).toEqual([1, 1]);
  expect(q.reservasPorPeriodo(b)).toEqual({ manha: 0, tarde: 1, noite: 0 });
});

test("horas do quadro, régua, bloco cortado e parte já jogada", () => {
  const b = blocos([item("Campo 1", 1080, 1170), item("Campo 1", 1170, 1260)]);
  const eixo = q.eixoDaAgenda("agora", q.blocosDoPeriodo("agora", b, 1160), q.janelaDoPeriodo("agora", b, 1160));
  expect(eixo).toEqual({ de: 1110, ate: 1260 });
  expect(q.eixoDaAgenda("noite", [], { de: 1080, ate: 1440 })).toEqual({ de: 1080, ate: 1440 });
  expect(q.marcasDaRegua(eixo, 1160)).toEqual([1200]); // 19h some: a linha do agora está a 20 minutos
  expect(q.marcasDaRegua({ de: 1080, ate: 1260 }, null)).toEqual([1080, 1140, 1200]);
  expect(q.trecho(b[0], eixo, 1160)).toEqual({ de: 1110, ate: 1170, cortado: true, feito: 50 / 60 });
});

test("horários curtos: linha em sequência no computador, hora mais alta no celular", () => {
  const de = (minutos: number) => blocos([item("Campo 1", 1080, 1080 + minutos)], [], 0), seis = { de: 1080, ate: 1440 }, doze = { de: 720, ate: 1440 };
  expect([q.linhaEmSequencia(de(60), seis), q.linhaEmSequencia(de(30), seis), q.linhaEmSequencia(de(60), doze), q.linhaEmSequencia([], seis)]).toEqual([false, true, true, false]);
  expect([60, 45, 40, 30, 15].map((d) => q.alturaDaHora(de(d), seis))).toEqual([68, 68, 74, 98, 196]);
});

test("resumo da cabeça", () => {
  const b = (tipo: q.Bloco["tipo"], inicio: number, tempo: q.Tempo = "futuro"): q.Bloco => ({ chave: "x", tipo, quadraId: "q", inicio, fim: inicio + 60, tempo, titulo: "", centavos: 0, online: false });
  const nove = Array.from({ length: 9 }, () => b("reserva", 1080)), livres = [b("livre", 1200), b("livre", 1260), b("livre", 1320)];
  expect(q.resumoDoQuadro("noite", [...nove, ...livres], false)).toBe("9 reservas e 3 horários livres à noite");
  expect(q.resumoDoQuadro("noite", nove, false)).toBe("9 reservas, nenhum horário livre à noite");
  expect(q.resumoDoQuadro("noite", livres, false)).toBe("Nenhuma reserva e 3 horários livres à noite");
  expect(q.resumoDoQuadro("tarde", [b("bloqueio", 780), b("vago", 840, "passado")], false)).toBe("Nenhuma reserva nem horário livre à tarde");
  expect(q.resumoDoQuadro("manha", [], false)).toBe("Sem horários de manhã");
  expect([q.resumoDoQuadro("noite", nove, true), q.resumoDoQuadro("noite", [], true)]).toEqual(["9 reservas à noite", "Nenhuma reserva à noite"]);
  expect(q.resumoDoQuadro("agora", [b("reserva", 1080, "passado"), b("reserva", 1140, "andamento"), b("livre", 1200)], false)).toBe("1 reserva e 1 horário livre nas próximas horas");
});

test("nome de cada bloco para leitor de tela, com o valor certo", () => {
  const b = blocos([
    item("Campo 1", 1020, 1080, { pagamento: "arena", jogador: "Conta apagada" }), item("Campo 1", 1080, 1140), item("Campo 1", 1200, 1260, { pagamento: "arena" }),
    item("Campo 1", 1260, 1320, { tipo: "bloqueio", jogador: null, motivo: "manutenção", totalCentavos: null, pagamento: null }),
  ], [[1140, 1200], [1380, 1440]]);
  expect(b.map((x) => q.textosDoBloco(x, "Campo 1").nome)).toEqual([
    "Conta apagada, Campo 1, 17h às 18h, R$ 220 na arena", "Rafael Moura, Campo 1, 18h às 19h, R$ 220 pago", "Vago, Campo 1, 19h às 20h",
    "Rafael Moura, Campo 1, 20h às 21h, Receber R$ 220", "Bloqueado: manutenção, Campo 1, 21h às 22h", "Livre, Campo 1, 23h às 24h, R$ 220",
  ]);
});

test("título, ordem das quadras e canceladas", () => {
  expect([q.tituloDaAgenda(16, HOJE, AGORA), q.tituloDaAgenda(1, "2027-01-15", AGORA), q.tituloDaAgenda(0, "2027-01-22", AGORA)]).toEqual(["16 reservas hoje", "1 reserva amanhã", "Nenhuma reserva em 22 de janeiro"]);
  expect(q.emOrdemDeNome([{ nome: "Campo 10" }, { nome: "areia 1" }, { nome: "Campo 2" }]).map((x) => x.nome)).toEqual(["areia 1", "Campo 2", "Campo 10"]);
  const c = { situacao: "cancelada" };
  const itens = [item("Areia 1", 1080, 1140, { ...c, canceladaPor: "jogador" }), item("Areia 1", 960, 1020, { ...c, canceladaPor: "dono", motivoCancelamento: "Chuva" }), item("Areia 1", 1200, 1260), item("Areia 1", 1260, 1320, { ...c, tipo: "bloqueio" })];
  expect(q.canceladasDoDia(itens)).toEqual([
    { id: "Areia 1-960", jogador: "Rafael Moura", onde: "Areia 1, das 16h às 17h", motivo: "Cancelada pela arena: Chuva" },
    { id: "Areia 1-1080", jogador: "Rafael Moura", onde: "Areia 1, das 18h às 19h", motivo: "Cancelada pelo jogador" },
  ]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/agenda-quadro.test.ts` → FAIL: não encontra `@/app/painel/agenda/quadro`.
- [ ] **Step 3: Implementar.** O que os testes não fixam sozinhos:
  - A ordem dos blocos segue a das quadras recebidas e, em cada uma, o início. Livre ou vago que esbarra em reserva ou bloqueio não é criado.
  - "Agora" mostra o que está em andamento e o que começa entre o começo da janela e as 6 horas; os outros períodos, tudo o que toca a janela.
  - A marca de hora some quando fica a 24 minutos ou menos da linha do agora.
  - Sequência: menor trecho visível da linha abaixo de 9,5% do eixo. Altura da hora: a maior entre 68 e `ceil(49 × 60 ÷ menor trecho visível)`; os 49 px são 44 de toque e 5 de intervalo.
- [ ] **Step 4: Rodar** o mesmo comando e `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(agenda): regras do quadro, do período e da régua`

### Task 7: Endereço da Agenda e dias

**Agente:** `web`

**Files:**
- Create: `app/painel/agenda/dias.ts`, `app/painel/agenda/url.ts`
- Modify: `app/painel/agenda/apresentacao.ts` (as funções de calendário mudam de casa)
- Test: Create `tests/agenda-url.test.ts`

**Interfaces:**
- Consumes: `PeriodoAgenda` (tarefa 6); `plural` (tarefa 4).
- Produces, em `dias.ts`: `Valor = string | string[] | undefined`; `primeiroDe(v: Valor): string | undefined`; `somaDias`, `faixaDoDono`, `lerDiaDono`, `mesesDoDono`, `lerMesDono`, `calendarioDoDono`, com as assinaturas de hoje; `mesesDasContagens(agora: Date, mesAberto: string | null): string[]` (o mês atual é sempre o primeiro); `diasDaFaixa(agora: Date, porDia: Map<string, number>, escolhido: string): { dia: string; nome: string; numero: number; conta: string; escolhido: boolean }[]`; `mesVizinho(mes: string, passo: -1 | 1, agora: Date): string | null`.
- Produces, em `url.ts`:

```ts
type Params = Record<string, Valor>; type Aviso = { ok: string } | { bloqueados: number; pulados: number };
type PedidoAgenda = {
  dia: string; periodo: PeriodoAgenda | null; quadra: string | null; mes: string | null; // mes: calendário aberto; null = 10 dias
  busca: string | null; pagina: number; reserva: string | null; cancelar: boolean; livres: string | null; aviso: Aviso | null;
};
function lerPedido(params: Params, quadras: { id: string }[], agora: Date): PedidoAgenda;
function hrefAgenda(a: Partial<PedidoAgenda>, hoje: string): string;
// base: a tela de agora sem a escolha; volta: a base sem o aviso
function linksDaAgenda(p: PedidoAgenda, hoje: string): {
  base: string; volta: string; semBusca: string; dia(dia: string): string; quadra(id: string | null): string;
  periodo(p: PeriodoAgenda): string; mes(mes: string | null): string; pagina(n: number): string;
};
type LinksDaAgenda = ReturnType<typeof linksDaAgenda>;
function voltaSegura(v: unknown): string;
function comAviso(volta: string, aviso: Record<string, string>): string;
function textoDoAviso(a: Aviso | null): string | null;
```

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { diasDaFaixa, mesVizinho, mesesDasContagens } from "@/app/painel/agenda/dias";
import { comAviso, hrefAgenda, lerPedido, linksDaAgenda, textoDoAviso, voltaSegura, type PedidoAgenda } from "@/app/painel/agenda/url";

const AGORA = new Date("2027-01-14T22:20:00Z"), HOJE = "2027-01-14", Q = "11111111-1111-4111-8111-111111111111";
const ler = (p: Record<string, string | string[]>, agora = AGORA) => lerPedido(p, [{ id: Q }], agora);
const VAZIO: PedidoAgenda = { dia: HOJE, periodo: null, quadra: null, mes: null, busca: null, pagina: 1, reserva: null, cancelar: false, livres: null, aviso: null };

test("valor inválido é ignorado, nunca dá erro", () => {
  expect(ler({})).toEqual(VAZIO);
  expect(ler({ dia: "2027-02-30", periodo: "madrugada", quadra: "outra", mes: "2027-02", pagina: "3", ok: "hackeado", bloqueados: "3" })).toEqual(VAZIO);
  expect(ler({ dia: ["2027-01-15", "x"], periodo: "noite", quadra: Q, ver: "mes", mes: "2026-10" })).toEqual({ ...VAZIO, dia: "2027-01-15", periodo: "noite", quadra: Q, mes: "2026-10" });
  expect(["2026-10-01", "2026-09-30", "2027-02-13", "2027-02-14"].map((dia) => ler({ dia }).dia)).toEqual(["2026-10-01", HOJE, "2027-02-13", HOJE]);
  expect([ler({ ver: "mes", mes: "2026-09" }).mes, ler({ busca: "  Ana ", pagina: "3" }).busca, ler({ busca: "Ana", pagina: "3" }).pagina, ler({ busca: "Ana", pagina: "0" }).pagina]).toEqual(["2027-01", "Ana", 3, 1]);
});

test("Agora só vale hoje; depois da meia-noite, a URL sem dia já é a do dia novo", () => {
  const zeroUm = new Date("2027-01-15T03:01:00Z");
  expect([ler({ periodo: "agora" }).periodo, ler({ periodo: "agora", dia: "2027-01-15" }).periodo]).toEqual(["agora", null]);
  expect([ler({ periodo: "agora" }, zeroUm).dia, ler({ dia: HOJE, periodo: "agora" }, zeroUm).periodo]).toEqual(["2027-01-15", null]);
});

test("endereço: ordem fixa, e hoje sai sem dia", () => {
  expect([hrefAgenda({}, HOJE), hrefAgenda({ dia: HOJE }, HOJE)]).toEqual(["/painel", "/painel"]);
  expect(hrefAgenda({ dia: "2027-01-15", periodo: "noite", quadra: Q, mes: "2027-01", busca: "Ana Sá", pagina: 2, reserva: "r1", cancelar: true, aviso: { ok: "cancelada" } }, HOJE))
    .toBe(`/painel?dia=2027-01-15&periodo=noite&quadra=${Q}&ver=mes&mes=2027-01&busca=Ana+S%C3%A1&pagina=2&reserva=r1&cancelar=1&ok=cancelada`);
});

test("links: trocar de dia limpa quase tudo; quadra, período e mês limpam só a escolha", () => {
  const l = linksDaAgenda({ ...VAZIO, dia: "2027-01-15", periodo: "tarde", quadra: Q, mes: "2027-01", reserva: "r1", cancelar: true, aviso: { bloqueados: 1, pulados: 0 } }, HOJE);
  expect(l.dia("2027-01-16")).toBe(`/painel?dia=2027-01-16&quadra=${Q}&ver=mes&mes=2027-01`);
  expect(l.quadra(null)).toBe("/painel?dia=2027-01-15&periodo=tarde&ver=mes&mes=2027-01&bloqueados=1&pulados=0");
  expect(l.periodo("noite")).toBe(`/painel?dia=2027-01-15&periodo=noite&quadra=${Q}&ver=mes&mes=2027-01&bloqueados=1&pulados=0`);
  expect(l.mes(null)).toBe(`/painel?dia=2027-01-15&periodo=tarde&quadra=${Q}&bloqueados=1&pulados=0`);
  expect(l.volta).toBe(`/painel?dia=2027-01-15&periodo=tarde&quadra=${Q}&ver=mes&mes=2027-01`);
  const busca = linksDaAgenda({ ...VAZIO, periodo: "noite", busca: "Ana", pagina: 3 }, HOJE);
  expect([busca.quadra(Q), busca.pagina(2), busca.semBusca]).toEqual([`/painel?periodo=noite&quadra=${Q}&busca=Ana`, "/painel?periodo=noite&busca=Ana&pagina=2", "/painel?periodo=noite"]);
});

test("volta segura: só a própria agenda, inclusive com nome estranho na busca", () => {
  const nome = "João d'Ávila (50%) _\"x\" 🎾", estranha = hrefAgenda({ busca: nome }, HOJE);
  expect(voltaSegura(estranha)).toBe(estranha);
  expect(ler(Object.fromEntries(new URL(`https://x${estranha}`).searchParams)).busca).toBe(nome);
  for (const ruim of ["/painel/reservas?dia=2027-01-15", "/painel/quadras", "//evil.com", "https://evil.com/painel", "/painel?x=<b>", "/painel#x", null]) expect(voltaSegura(ruim)).toBe("/painel");
});

test("aviso: troca o anterior, fecha a barra e tem texto fixo", () => {
  expect(comAviso("/painel?periodo=noite&ok=cancelada&reserva=r1&cancelar=1&livres=q.1-2", { bloqueados: "2", pulados: "0" })).toBe("/painel?periodo=noite&bloqueados=2&pulados=0");
  const texto = (p: Record<string, string>) => textoDoAviso(ler(p).aviso);
  expect(texto({})).toBeNull();
  expect(texto({ ok: "cancelada" })).toBe("Reserva cancelada. O horário voltou a ficar livre e o jogador vai receber um e-mail.");
  expect(texto({ ok: "desbloqueado" })).toBe("Horário desbloqueado. Os jogadores já podem reservar.");
  expect(texto({ bloqueados: "1", pulados: "0" })).toBe("1 horário bloqueado. Ninguém consegue reservar.");
  expect(texto({ bloqueados: "3", pulados: "1" })).toBe("3 horários bloqueados. 1 pulado (já ocupado ou começado).");
  expect(texto({ bloqueados: "0", pulados: "2" })).toBe("Nenhum horário bloqueado. 2 pulados (já ocupados ou começados).");
});

test("faixa de 10 dias, meses das contagens e setas do mês", () => {
  const faixa = diasDaFaixa(AGORA, new Map([[HOJE, 16], ["2027-01-15", 1]]), HOJE);
  expect(faixa.slice(0, 3).map((d) => [d.dia, d.nome, d.numero, d.conta, d.escolhido])).toEqual([
    [HOJE, "hoje", 14, "16 reservas", true], ["2027-01-15", "amanhã", 15, "1 reserva", false], ["2027-01-16", "sáb", 16, "0 reservas", false],
  ]);
  expect([faixa.length, faixa[9].dia]).toEqual([10, "2027-01-23"]);
  expect([mesesDasContagens(AGORA, null), mesesDasContagens(new Date("2027-01-28T15:00:00Z"), null), mesesDasContagens(AGORA, "2026-12")]).toEqual([["2027-01"], ["2027-01", "2027-02"], ["2027-01", "2026-12"]]);
  expect([mesVizinho("2026-10", -1, AGORA), mesVizinho("2026-10", 1, AGORA), mesVizinho("2027-02", 1, AGORA)]).toEqual([null, "2026-11", null]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/agenda-url.test.ts` → FAIL: `dias.ts` e `url.ts` não existem.
- [ ] **Step 3: Implementar.** As funções de calendário são movidas, não reescritas; até a tarefa 10, `apresentacao.ts` as reexporta de `./dias`. Aviso aceito: `ok` em `cancelada`, `bloqueado`, `removido` ou `desbloqueado` (`bloqueado` é o texto de 1 bloqueado, `removido` o de desbloqueado), ou `bloqueados` e `pulados` com até 2 algarismos.
- [ ] **Step 4: Rodar** `npx vitest run tests/agenda-url.test.ts tests/painel-reservas-apresentacao.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `feat(agenda): endereço, dias e avisos da agenda nova`

### Task 8: A Agenda montada no servidor

**Agente:** `web`

**Files:**
- Create: `app/componentes/cena/posicoes.ts`, `app/painel/cena-parada.tsx`, `app/painel/toque.tsx`, `app/painel/agenda/filtros.tsx`, `app/painel/agenda/quadro-do-dia.tsx`
- Modify: `app/painel/page.tsx` (refeita), `app/componentes/cena-quadra.tsx:154-163`, `app/painel/painel.css`
- Test: Create `tests/cena-posicoes.test.ts`

**Interfaces:**
- Consumes: tarefas 4 a 7; `agendaDaArena`, `resumoDoMes`, `listarQuadras`; `tipoDeQuadra(q.esporte || q.nome)` (`app/quadro-home.ts`); `MiniaturaDaQuadra({ tipo, camera })` (`app/componentes/miniatura-quadra.tsx`); `TipoDeQuadra` e `FormatoDaCena` (`app/componentes/cena/geometria.ts`); `diaPorExtenso` (`app/a/[slug]/apresentacao.ts`).
- Produces:
  - `posicoesDaCena(tipo: TipoDeQuadra, formato: FormatoDaCena): { cameras: { left: string; top: string }; botao: { left: string; top: string }; dupla: boolean }`
  - `CenaParada({ tipo, children }: { tipo: TipoDeQuadra; children?: ReactNode })`; `Toque()`, sem propriedades, dentro de cada `Link`: usa `useLinkStatus` e mostra um traço que pulsa só depois de 120 ms
  - `type QuadraDoQuadro = { id: string; nome: string; esporte: string; tipo: TipoDeQuadra; camera: EstadoCamera }`
  - `type QuadroProps = { quadras: QuadraDoQuadro[]; blocos: Bloco[]; periodo: PeriodoAgenda; minuto: number | null; passou: boolean; diaDaSemana: number; escolhidos?: ReadonlySet<string>; hrefDo?: (b: Bloco) => string; aoTocar?: (e: MouseEvent<HTMLAnchorElement>, b: Bloco) => void }`; `blocos` é o dia inteiro, e o quadro recorta o período com as funções da tarefa 6
  - `QuadroDoDia(props: QuadroProps)`, com a legenda, sem estado e sem `"use client"`: a tarefa 9 o usa no navegador
  - em `filtros.tsx`, as duas no servidor: `FiltrosDaAgenda(p: { pedido: PedidoAgenda; links: LinksDaAgenda; agora: Date; porDia: Map<string, number>; quadras: { id: string; nome: string; tipo: TipoDeQuadra }[] })` e `CabecaDoDia(p: { dia: string; hoje: boolean; resumo: string; periodo: PeriodoAgenda; contagens: Record<PeriodoDoDia, number>; naFaixa: boolean; links: LinksDaAgenda })`, com o `h2#dia-titulo`, o resumo e os períodos

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { posicoesDaCena } from "@/app/componentes/cena/posicoes";

test.each([
  ["society", { cameras: { left: "62.22%", top: "16.06%" }, botao: { left: "61.85%", top: "80.40%" }, dupla: true }],
  ["beach", { cameras: { left: "74.25%", top: "15.98%" }, botao: { left: "74.53%", top: "81.63%" }, dupla: false }],
  ["padel", { cameras: { left: "74.25%", top: "15.98%" }, botao: { left: "74.53%", top: "81.63%" }, dupla: false }],
] as const)("etiquetas da câmera e do botão no mesmo lugar de hoje: %s", (tipo, esperado) => {
  expect(posicoesDaCena(tipo, "larga")).toEqual(esperado);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/cena-posicoes.test.ts` → FAIL: `posicoes.ts` não existe.
- [ ] **Step 3: Extrair** `posicoes` de `cena-quadra.tsx` para `posicoesDaCena` e usá-la lá. Rodar o teste → PASS. A home não muda.
- [ ] **Step 4: Dados da página.** Duas rodadas de consulta, com `agora` lido uma vez só:

```ts
const [quadras, horarios] = await Promise.all([listarQuadras(db, arenaId), horariosDaArena(db, arenaId)]);
const pedido = lerPedido(await searchParams, quadras, agora);
const [itens, ...resumos] = await Promise.all([
  agendaDaArena(db, arenaId, agora, { de: pedido.dia, ate: pedido.dia }),
  ...mesesDasContagens(agora, pedido.mes).map((mes) => resumoDoMes(db, arenaId, pedido.quadra, mes, agora)),
]);
```

`resumos[0]` é o do mês atual: `semana` e `aReceberCentavos` dele são os dois números da abertura. As contagens dos dias juntam o `porDia` de todos. Com `pedido.quadra`, só ela entra no quadro, no título, nas câmeras e nas canceladas.

- [ ] **Step 5: Abertura.** `CenaParada`: a imagem `/cena/<tipo>-larga` (AVIF 1408w e 2200w, com o WebP de reserva), sem animação e escondida do leitor de tela. O tipo é o da quadra filtrada ou, sem filtro, o da primeira em ordem de nome. Título `tituloDaAgenda(n, dia, agora)`, com `n` somando `reservasPorPeriodo(blocos)`; a linha com os dois números e "até o fim de " mais `mesEmTexto` do mês atual (no celular o "em reservas" some da vista e fica para leitor de tela); os avisos de `camerasDaAbertura`, no computador ao lado do poste e no celular só o vermelho, embaixo dos números. Arena sem quadra: título, linha e mais nada.
- [ ] **Step 6: Filtros e cabeça** (`filtros.tsx`, spec "Agenda: dia, quadra e período"). `FiltrosDaAgenda`: dias, "Ver o mês" e "Ver 10 dias", calendário com setas (`mesVizinho`; `null` fica apagada e sem link), botões de quadra (a acesa leva a todas; somem com uma quadra só) e a busca: formulário `GET` para `/painel` com `busca` e, em campos ocultos, o que o pedido tiver de `dia`, `periodo`, `quadra`, `ver` e `mes`. No celular a lupa é um `<a href="#busca-jogador">` comum, porque o `Link` do Next não atualiza o `:target`; o campo aparece por `:target`, foco ou busca ativa. `CabecaDoDia`: períodos com contagem e "Agora" primeiro, sem número, só hoje; no celular, o dia e o resumo ficam só para leitor de tela quando o dia está aceso na faixa de 10 dias (`naFaixa`).
- [ ] **Step 7: Quadro** (`quadro-do-dia.tsx`). Um HTML só; o CSS vira a direção no corte de 56rem. A marcação é a do desenho: `.pn-quadro` (`--n` quadras, `--horas`, `--hora-alta` em px) com `.pn-regua` (escondida do leitor de tela) e uma `section.pn-linha[data-piso]` por quadra, com `ol.pn-faixa > li` (`--de`, `--tam` e `--feito` em %, saídos de `trecho`). O bloco que abre algo é um `<a id="b-<chave>">` com `aria-label` de `textosDoBloco`; o vago é `<span>`. Sem `hrefDo`, todos saem como `<span>`. `linhaEmSequencia` só tem efeito no computador, `--hora-alta` só no celular. A linha do agora fica atrás dos blocos. Vazio, legenda e canceladas com os textos do spec; "Criar horários" leva a `/painel/quadras/<id>?semana=<dia da semana>#horarios`, que só abre no dia certo a partir da etapa 4. A página põe `CabecaDoDia` e `QuadroDoDia` em `section.pn-quadro-area` (`aria-labelledby="dia-titulo"`) e, depois, as canceladas. Cancelar e bloquear voltam na tarefa 9; antes dela nada disto é publicado.
- [ ] **Step 8: Estilo.** Portar do `replay.css` as partes "Painel que sobe na abertura", "Mês", "Quadro", "Celular e tablet em pé" e "Telas médias", com as medidas e cores da parte "Medidas e cores novas" do spec. Das três direções do arquivo vale a de `.eixo-auto`, sem esse prefixo; `.eixo-pe` e `.eixo-deitado` ficam de fora. Nome comprido quebra em qualquer letra (`overflow-wrap: anywhere`) e corta em 2 linhas. No celular, o que não cabe no bloco some na ordem do spec (horário, valor, segunda linha do nome), pela altura dele: `container-type: size` no `li`.
- [ ] **Step 9: Rodar** `npx vitest run tests/cena-posicoes.test.ts tests/estilos-painel.test.ts tests/quadro-home.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 10: Conferir na tela.** A primeira tela nas quatro horas; as larguras; arenas de 1, 3 e 10 quadras sem bloco por cima de outro nem menor que 44 px; dia passado, dia vazio e o mês; nomes de 60 letras; sem JavaScript, trocar dia, período, quadra e mês.
- [ ] **Step 11: Commit** `feat(agenda): quadro com as quadras lado a lado`

### Task 9: Escolher, cancelar, bloquear e desbloquear

**Agente:** `web`

**Files:**
- Create: `app/painel/agenda/escolha.ts`, `app/painel/agenda/mensagens.ts`, `app/painel/agenda/agenda-viva.tsx`, `app/painel/agenda/barra.tsx`
- Modify: `app/painel/agenda/actions.ts`, `app/painel/page.tsx`, `app/painel/painel.css`
- Delete: `app/painel/agenda/formularios.tsx`
- Test: Create `tests/agenda-escolha.test.ts`, `tests/agenda-acoes.test.ts`

**Interfaces:**
- Consumes: `Bloco` (6); `PedidoAgenda`, `voltaSegura`, `comAviso`, `textoDoAviso` (7); `QuadroDoDia` e `QuadroProps` (8); `bloquearHorarios`, `cancelarPeloDono`, `removerBloqueio`.
- Produces, em `escolha.ts`:

```ts
type Escolha = { tipo: "nada" } | { tipo: "item"; chave: string; cancelando: boolean } | { tipo: "livres"; quadraId: string; chaves: string[] };
type Barra =
  | { tipo: "reserva"; id: string; quadraId: string; nome: string; onde: string; valor: string; pagamento: string; pode: boolean; situacao: string | null; cancelando: boolean; pergunta: string; aviso: string }
  | { tipo: "bloqueio"; id: string; quadraId: string; nome: string; onde: string; pode: boolean }
  | { tipo: "livres"; quadraId: string; nome: string; onde: string; valor: string; botao: string; todos: string | null; h: string[] };
const NADA: Escolha; const LIVRES_MAX = 48; // cópia: reservas.ts não pode ir para o navegador
function valida(e: Escolha, blocos: Bloco[]): Escolha;
function lerEscolha(p: Pick<PedidoAgenda, "reserva" | "cancelar" | "livres">, blocos: Bloco[]): Escolha;
function tocar(e: Escolha, b: Bloco, blocos: Bloco[]): Escolha;
function livresDoDia(quadraId: string, blocos: Bloco[]): Escolha;
function comEscolha(base: string, e: Escolha): string;
function aoReceber(atual: { dia: string; base: string; escolha: Escolha }, nova: { dia: string; base: string; inicial: Escolha }, blocos: Bloco[]): Escolha;
function dadosDaBarra(e: Escolha, blocos: Bloco[], quadras: { id: string; nome: string }[], quando: string): Barra | null; // quando: "hoje", "sexta, 15 de janeiro"
```

- Produces, em `actions.ts`: `type EstadoAgenda = { erro: string | null; campo: "motivo" | null; motivo: string }`; `cancelarReservaDonoAction`, `removerBloqueioAction` e `bloquearAction`, todas `(estado: EstadoAgenda, form: FormData) => Promise<EstadoAgenda>`, com os campos de hoje (`reservaId`, `quadraId`, `dia`, `h` repetido, `motivo`, `volta`).
- Produces, em `agenda-viva.tsx`: `type DadosAgenda = Omit<QuadroProps, "escolhidos" | "hrefDo" | "aoTocar"> & { dia: string; base: string; volta: string; quando: string; inicial: Escolha; aviso: string | null }`; `AgendaViva({ dados, cabeca, children }: { dados: DadosAgenda; cabeca: ReactNode; children?: ReactNode })`.

- [ ] **Step 1: Teste da escolha, que falha**

```ts
import { expect, test } from "vitest";
import { BLOQUEIO_MAX_HORARIOS } from "@/app/lib/reservas";
import { aoReceber, comEscolha, dadosDaBarra, lerEscolha, livresDoDia, LIVRES_MAX, NADA, tocar, type Escolha } from "@/app/painel/agenda/escolha";
import type { Bloco } from "@/app/painel/agenda/quadro";

const b = (quadraId: string, inicio: number, tipo: Bloco["tipo"] = "livre", mais: Partial<Bloco> = {}): Bloco => ({
  chave: tipo === "livre" || tipo === "vago" ? `${quadraId}.${inicio}-${inicio + 60}` : `${tipo}-${inicio}`, tipo, quadraId, inicio, fim: inicio + 60, tempo: "futuro", titulo: "Rafael Moura", centavos: 22000, online: true, ...mais,
});
const BLOCOS = [b("c1", 960, "vago", { tempo: "passado" }), b("c1", 1080), b("c1", 1140, "reserva"), b("c1", 1200, "bloqueio", { titulo: "manutenção" }), b("c1", 1260), b("c1", 1320), b("c2", 1260)];
const [VAGO, L18, RESERVA, BLOQUEIO, L21, L22, OUTRA] = BLOCOS;
const DOIS: Escolha = { tipo: "livres", quadraId: "c1", chaves: [L21.chave, L22.chave] };
const ler = (p: { reserva?: string; cancelar?: boolean; livres?: string }, blocos = BLOCOS) => lerEscolha({ reserva: null, cancelar: false, livres: null, ...p }, blocos);
const barra = (e: Escolha, blocos = BLOCOS) => dadosDaBarra(e, blocos, [{ id: "c1", nome: "Campo 1" }, { id: "c2", nome: "Areia 1" }], "hoje");

test("lê a escolha da URL e descarta o que não vale", () => {
  expect(ler({ reserva: RESERVA.chave, cancelar: true })).toEqual({ tipo: "item", chave: "reserva-1140", cancelando: true });
  expect(ler({ reserva: BLOQUEIO.chave, cancelar: true })).toEqual({ tipo: "item", chave: "bloqueio-1200", cancelando: false });
  for (const nada of [{}, { reserva: "de outra arena" }, { reserva: L18.chave }, { livres: "c9.1080-1140" }, { livres: "c1" }, { livres: "..-." }]) expect(ler(nada)).toEqual(NADA);
  // repetido, ocupado e inventado saem; o resto fica, em ordem
  expect(ler({ livres: "c1.1320-1380.1260-1320.1260-1320.1140-1200.1-2" })).toEqual(DOIS);
});

test("no máximo 48 livres por vez", () => {
  const muitos = Array.from({ length: 60 }, (_, i) => b("c1", i * 20, "livre", { chave: `c1.${i * 20}-${i * 20 + 20}`, fim: i * 20 + 20 }));
  const todos = livresDoDia("c1", muitos);
  expect([LIVRES_MAX, todos.tipo === "livres" && todos.chaves.length]).toEqual([BLOQUEIO_MAX_HORARIOS, 48]);
  expect(ler({ livres: `c1.${muitos.map((m) => `${m.inicio}-${m.fim}`).join(".")}` }, muitos)).toEqual(todos);
  expect(tocar(todos, muitos[59], muitos)).toEqual(todos);
  expect([barra(tocar(NADA, muitos[0], muitos), muitos), barra(todos, muitos)]).toMatchObject([{ todos: "Escolher os 48 primeiros livres do dia" }, { todos: null }]);
});

test("tocar: soma na mesma quadra, recomeça em outra, tira ao repetir", () => {
  expect(tocar(tocar(NADA, L22, BLOCOS), L21, BLOCOS)).toEqual(DOIS);
  expect(tocar(DOIS, OUTRA, BLOCOS)).toEqual({ tipo: "livres", quadraId: "c2", chaves: [OUTRA.chave] });
  expect(tocar(DOIS, L22, BLOCOS)).toEqual({ ...DOIS, chaves: [L21.chave] });
  expect(tocar(DOIS, RESERVA, BLOCOS)).toEqual({ tipo: "item", chave: RESERVA.chave, cancelando: false });
  expect(tocar({ tipo: "item", chave: RESERVA.chave, cancelando: true }, RESERVA, BLOCOS)).toEqual(NADA);
  expect(tocar(DOIS, VAGO, BLOCOS)).toEqual(DOIS);
});

test("a escolha vira endereço e volta igual", () => {
  expect(comEscolha("/painel", DOIS)).toBe("/painel?livres=c1.1260-1320.1320-1380");
  expect(ler({ livres: "c1.1260-1320.1320-1380" })).toEqual(DOIS);
  expect(comEscolha("/painel?periodo=noite", { tipo: "item", chave: "r1", cancelando: true })).toBe("/painel?periodo=noite&reserva=r1&cancelar=1");
  expect(comEscolha("/painel?periodo=noite", NADA)).toBe("/painel?periodo=noite");
});

test("dados novos do servidor: mantém a escolha, tira o que sumiu e nunca a leva para outro dia", () => {
  const tela = { dia: "2027-01-14", base: "/painel" };
  expect(aoReceber({ ...tela, escolha: DOIS }, { ...tela, inicial: NADA }, BLOCOS)).toEqual(DOIS);
  expect(aoReceber({ ...tela, escolha: DOIS }, { ...tela, inicial: NADA }, BLOCOS.filter((x) => x !== L21))).toEqual({ ...DOIS, chaves: [L22.chave] });
  expect(aoReceber({ ...tela, escolha: DOIS }, { ...tela, dia: "2027-01-15", inicial: DOIS }, BLOCOS)).toEqual(NADA); // virou meia-noite
  expect(aoReceber({ ...tela, escolha: DOIS }, { dia: "2027-01-15", base: "/painel?dia=2027-01-15", inicial: NADA }, BLOCOS)).toEqual(NADA);
});

test("textos da barra", () => {
  const cancelando: Escolha = { tipo: "item", chave: RESERVA.chave, cancelando: true };
  expect(barra(cancelando)).toEqual({
    tipo: "reserva", id: "reserva-1140", quadraId: "c1", nome: "Rafael Moura", onde: "Campo 1, hoje das 19h às 20h", valor: "R$ 220", pagamento: "pago online", pode: true, situacao: null, cancelando: true,
    pergunta: "Cancelar a reserva de Rafael Moura?", aviso: "Os R$ 220 pagos online voltam inteiros para o jogador. O horário fica livre e o jogador recebe um e-mail.",
  });
  const naArena = (tempo: Bloco["tempo"]) => barra(cancelando, [b("c1", 1140, "reserva", { online: false, tempo })]);
  expect(naArena("futuro")).toMatchObject({ pagamento: "a receber na arena", pode: true, situacao: null, aviso: "O horário fica livre e o jogador recebe um e-mail." });
  expect(naArena("andamento")).toMatchObject({ pagamento: "a receber na arena", pode: false, situacao: "Em andamento" });
  expect(naArena("passado")).toMatchObject({ pagamento: "na arena", pode: false, situacao: "Já terminou" });
  expect(barra(ler({ reserva: BLOQUEIO.chave }))).toEqual({ tipo: "bloqueio", id: "bloqueio-1200", quadraId: "c1", nome: "manutenção", onde: "Campo 1, hoje das 20h às 21h. Bloqueado por você.", pode: true });
  expect(barra(DOIS)).toEqual({ tipo: "livres", quadraId: "c1", nome: "2 horários livres", onde: "Campo 1, hoje das 21h às 23h", valor: "R$ 440", botao: "Bloquear 2 horários", todos: "Escolher os 3 livres do dia", h: ["1260-1320", "1320-1380"] });
  expect(barra(ler({ livres: "c1.1080-1140.1260-1320" }))).toMatchObject({ onde: "Campo 1, hoje das 18h às 19h e das 21h às 22h" });
  expect(barra(livresDoDia("c2", BLOCOS))).toMatchObject({ nome: "1 horário livre", botao: "Bloquear horário", todos: null });
  expect(barra(NADA)).toBeNull();
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/agenda-escolha.test.ts` → FAIL: `escolha.ts` não existe.
- [ ] **Step 3: Implementar `escolha.ts`** e rodar de novo → PASS.
- [ ] **Step 4: Teste das ações, que falha**

```ts
import { beforeEach, expect, test, vi } from "vitest";
import type { Db } from "@/app/lib/db";
import { diasDisponiveis } from "@/app/lib/disponibilidade";
import { criarContaJogador } from "@/app/lib/jogadores";
import { bloquearHorarios, criarReserva } from "@/app/lib/reservas";
import { bloquearAction, cancelarReservaDonoAction, removerBloqueioAction } from "@/app/painel/agenda/actions";
import { novoBanco } from "./db";
import { criarArena, criarHorariosDeHora, criarQuadra } from "./fixtures";

const m = vi.hoisted(() => ({ arenaId: "", db: null as unknown }));
vi.mock("@/app/painel/sessao-atual", () => ({ exigirSessao: async () => ({ arenaId: m.arenaId }) }));
vi.mock("@/app/lib/pool", () => ({ poolCompartilhado: () => m.db }));
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); } }));

const ZERO = { erro: null, campo: null, motivo: "" }, VOLTA = "/painel?periodo=noite";
const form = (campos: Record<string, string | string[]>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) for (const x of [v].flat()) f.append(k, x);
  return f;
};
let db: Db, arenaA: string, arenaB: string, quadraId: string, dia: string, jogadorId: string;

// A ação lê o relógio do servidor; por isso o dia usado fica 3 à frente de hoje.
beforeEach(async () => {
  db = await novoBanco();
  arenaA = (await criarArena(db, "A")).id;
  arenaB = (await criarArena(db, "B")).id;
  quadraId = (await criarQuadra(db, arenaA)).id;
  await criarHorariosDeHora(db, arenaA, quadraId, [0, 1, 2, 3, 4, 5, 6], 18, 22, 22000);
  dia = diasDisponiveis(new Date())[3].valor;
  const j = await criarContaJogador(db, { nome: "Rafael Moura", email: "rafael@exemplo.com", senha: "senha-de-teste-1", aceitouTermos: true });
  if (!j.ok) throw new Error(j.erro);
  jogadorId = j.jogadorId;
  Object.assign(m, { arenaId: arenaA, db });
});
async function reservar(inicio: number): Promise<string> {
  const r = await criarReserva(db, jogadorId, { quadraId, dia, inicio, qtd: 1 }, new Date());
  if (!r.ok) throw new Error(r.erro);
  return r.reservaId;
}

test("cancelar volta para a mesma tela; outra arena ou repetição não finge sucesso e devolve o texto", async () => {
  const reservaId = await reservar(1080), pedido = form({ reservaId, motivo: "Chuva", volta: VOLTA });
  const recusa = { erro: "Não foi possível cancelar. A reserva já começou ou não existe mais.", campo: null, motivo: "Chuva" };
  m.arenaId = arenaB;
  expect(await cancelarReservaDonoAction(ZERO, pedido)).toEqual(recusa);
  m.arenaId = arenaA;
  await expect(cancelarReservaDonoAction(ZERO, pedido)).rejects.toThrow(`REDIRECT ${VOLTA}&ok=cancelada`);
  expect(await cancelarReservaDonoAction(ZERO, pedido)).toEqual(recusa);
  expect(await cancelarReservaDonoAction(ZERO, form({ reservaId, motivo: "x".repeat(121), volta: VOLTA }))).toMatchObject({ erro: "O motivo pode ter até 120 caracteres.", campo: "motivo" });
});

test("bloquear pede o motivo no campo, pula o que um jogador tomou e guarda o texto no erro", async () => {
  const base = { quadraId, dia, volta: VOLTA, h: ["1080-1140", "1140-1200"] };
  expect(await bloquearAction(ZERO, form({ ...base, motivo: "  " }))).toEqual({ erro: "Escreva o motivo para bloquear", campo: "motivo", motivo: "" });
  expect(await bloquearAction(ZERO, form({ ...base, h: [], motivo: "Aula" }))).toEqual({ erro: "Escolha os horários para bloquear.", campo: null, motivo: "Aula" });
  await reservar(1080);
  await expect(bloquearAction(ZERO, form({ ...base, motivo: "Aula" }))).rejects.toThrow(`REDIRECT ${VOLTA}&bloqueados=1&pulados=1`);
});

test("desbloquear: volta suspeita cai na Agenda, e a segunda vez explica", async () => {
  await bloquearHorarios(db, arenaA, { quadraId, dia, horarios: [{ inicio: 1080, fim: 1140 }], motivo: "Aula" }, new Date());
  const { rows } = await db.query<{ id: string }>("select id from reservas where tipo = 'bloqueio'");
  const pedido = form({ reservaId: rows[0].id, volta: "https://evil.com" });
  await expect(removerBloqueioAction(ZERO, pedido)).rejects.toThrow("REDIRECT /painel?ok=desbloqueado");
  expect(await removerBloqueioAction(ZERO, pedido)).toMatchObject({ erro: "Não foi possível remover. O bloqueio já começou ou não existe mais." });
});
```

- [ ] **Step 5: Rodar.** `npx vitest run tests/agenda-acoes.test.ts` → FAIL: o estado devolvido não tem `campo` nem `motivo`.
- [ ] **Step 6: Ajustar as ações.** As quatro mensagens de `apresentacao.ts` vão para `mensagens.ts`, com `MSG_FALTA_MOTIVO = "Escreva o motivo para bloquear"`. Estorno e e-mail ao cancelar continuam na ordem de hoje. Em todo erro, `motivo` devolve o que foi escrito. Rodar → PASS.
- [ ] **Step 7: `AgendaViva`** (`"use client"`). Desenha a `section.pn-quadro-area` (cabeça, aviso e `QuadroDoDia`), depois `children` (as canceladas) e, por último, a barra. A barra é irmã da seção, filha direta da coluna `.pn-corpo` que ocupa a página: dentro da seção, o `sticky` pararia no fim dela.
  - Bloco: `href = comEscolha(base, tocar(escolha, b, blocos))`. O clique comum faz o mesmo na hora, com `history.replaceState(null, "", href)`; com Ctrl, Cmd, Shift ou botão do meio, segue o link.
  - `dados` novos do servidor passam por `aoReceber`. O motivo digitado fica no estado da tela e só se apaga quando a escolha muda de item ou de quadra; sem JavaScript, ele volta em `estado.motivo`.
  - Esc e "Fechar" fecham e devolvem o foco ao último bloco tocado (`b-<chave>`). "Cancelar reserva" leva o foco à pergunta (`tabIndex={-1}`). Um `role="status"` fora da vista lê nome e lugar a cada escolha.
  - Se a barra cobrir o bloco escolhido, a página rola a diferença mais 8 px, sem animação com movimento reduzido.
  - O aviso (`role="status"`, `tabIndex={-1}`) recebe o foco quando chega de uma ação feita ali, mesmo com o texto igual ao anterior (dois cancelamentos seguidos), e não quando a tela só se atualiza.
- [ ] **Step 8: `barra.tsx`** (spec, "Agenda: barra"; desenho, `section.barra`). `<section aria-label="Horário escolhido">` presa embaixo (`position: sticky`), acima do menu no celular, com `z-index` abaixo do topo. Em todos os estados, também ao cancelar, mostra a miniatura, a quadra, o dia e o horário (`onde`). Formulários com `useActionState`, `noValidate`, `volta` oculta e `key` da reserva, do bloqueio ou da quadra, para o erro de um item não aparecer em outro; erro do servidor na barra, com `role="alert"`; botão ocupado diz "Aguarde…". Sem motivo, o rótulo vira a mensagem, com `aria-invalid`; com JavaScript nem sai do navegador. "Cancelar reserva" (o primeiro), "Manter", "Fechar" e "Escolher os 6 livres do dia" são links que funcionam sem JavaScript. Com um campo da barra em foco, o menu de baixo some (`:has`) e a barra acompanha o `visualViewport`, porque o iPhone não encolhe a página com o teclado.
- [ ] **Step 9: Rodar** `npx vitest run tests/agenda-escolha.test.ts tests/agenda-acoes.test.ts tests/use-server.test.ts tests/estilos-painel.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 10: Conferir na tela.** Com e sem JavaScript: cancelar com motivo, bloquear um e vários, desbloquear. Só com o teclado. Bloquear dois horários depois de reservar um deles em outra janela: o aviso conta 1 pulado. Cancelar em duas janelas: a segunda mostra o erro com a barra aberta e o motivo escrito. O botão voltar do navegador não passa por escolhas antigas.
- [ ] **Step 11: Commit** `feat(agenda): barra para cancelar, bloquear e desbloquear`

### Task 10: Busca, volta para a aba e limpeza

**Agente:** `web`

**Files:**
- Create: `app/painel/agenda/busca.ts`, `app/painel/agenda/resultado.tsx`, `app/painel/agenda/recarrega.tsx`
- Modify: `app/painel/page.tsx`, `app/painel/painel.css`, `app/globals.css` (`.hm-esportes`, `.hm-titulo`, `.ag-*`)
- Delete: `app/painel/agenda/apresentacao.ts`, `tests/painel-reservas-apresentacao.test.ts`
- Test: Create `tests/agenda-busca.test.ts`, `tests/agenda-dias.test.ts`; Modify `tests/estilos-painel.test.ts`

**Interfaces:**
- Consumes: `buscarNaAgenda(db, arenaId, termo, pagina, agora, quadraId)`, `BUSCA_POR_PAGINA`; `quemCancelou` (6); `hrefAgenda`, `linksDaAgenda`, `faixaDoDono` (7).
- Produces: `type Achada = { id: string; quadraId: string; jogador: string; onde: string; situacao: string; href: string | null }`; `contagemDaBusca(total: number): string`; `achadas(itens: ItemAgenda[], quadra: string | null, agora: Date): Achada[]`; `deveRecarregar(saiuEm: number | null, agora: number): boolean`; `RecarregaAoVoltar(): null`.

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { instanteDoMinuto } from "@/app/lib/disponibilidade";
import type { ItemAgenda } from "@/app/lib/reservas";
import { achadas, contagemDaBusca, deveRecarregar } from "@/app/painel/agenda/busca";

const AGORA = new Date("2027-01-14T22:20:00Z");
const item = (dia: string, mais: Partial<ItemAgenda> = {}): ItemAgenda => ({
  id: "r1", tipo: "reserva", quadraId: "c1", quadra: "Campo 1", esporte: "", inicio: new Date(instanteDoMinuto(dia, 1080)), fim: new Date(instanteDoMinuto(dia, 1140)), situacao: "confirmada",
  jogador: "Juliana", totalCentavos: 22000, motivo: null, canceladaPor: null, motivoCancelamento: null, futura: true, pagamento: "online", ...mais,
});

test("contagem", () => {
  expect([contagemDaBusca(26), contagemDaBusca(1), contagemDaBusca(0)]).toEqual([
    "26 reservas encontradas, da mais nova para a mais antiga", "1 reserva encontrada", "Nenhuma reserva com esse nome. Confira a grafia ou busque só pelo primeiro nome.",
  ]);
});

test("cada reserva achada, com o caminho para o dia", () => {
  const cancelada = { situacao: "cancelada", canceladaPor: "jogador" };
  const lista = [item("2027-01-14"), item("2027-01-15", { totalCentavos: 16000, pagamento: "arena" }), item("2027-01-10", cancelada), item("2026-09-30")];
  expect(achadas(lista, "c1", AGORA).map((a) => [a.onde, a.situacao, a.href])).toEqual([
    ["Campo 1, hoje, das 18h às 19h", "R$ 220 pago online", "/painel?quadra=c1&reserva=r1"],
    ["Campo 1, amanhã, das 18h às 19h", "R$ 160 na arena", "/painel?dia=2027-01-15&quadra=c1&reserva=r1"],
    ["Campo 1, domingo, 10 de janeiro, das 18h às 19h", "Cancelada pelo jogador", "/painel?dia=2027-01-10&quadra=c1"],
    ["Campo 1, quarta, 30 de setembro, das 18h às 19h", "R$ 220 pago online", null],
  ]);
});

test("volta para a aba: só depois de 1 minuto fora", () => {
  expect([deveRecarregar(null, 100_000), deveRecarregar(40_001, 100_000), deveRecarregar(40_000, 100_000)]).toEqual([false, false, true]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/agenda-busca.test.ts` → FAIL: `busca.ts` não existe.
- [ ] **Step 3: Implementar** `busca.ts` e rodar → PASS.
- [ ] **Step 4: Resultado** (spec, "Agenda: avisos, busca e volta para a aba"). Entra no lugar do quadro; dias e quadras continuam em cima. Menos de 2 letras: só a frase do spec, sem consultar. Página depois da última mostra a última. "Página 1 de 3" com setas; "Voltar para a agenda" usa `semBusca`.
- [ ] **Step 5: `RecarregaAoVoltar`.** Guarda a hora em que a aba some e, ao voltar (`visibilitychange`, ou `pageshow` com `persisted`), chama `router.refresh()` quando `deveRecarregar`. Quem mantém a escolha e o texto é a tarefa 9.
- [ ] **Step 6: Limpar.** Os testes de `lerDiaDono`, `mesesDoDono`, `lerMesDono`, `faixaDoDono` e `calendarioDoDono` mudam para `tests/agenda-dias.test.ts`, com as mesmas expectativas e import de `agenda/dias`. Saem os dois arquivos apagados, o teste das classes `hm-*` e, do `globals.css`, `.ag-*`, `.hm-esportes` e `.hm-titulo`, depois de `grep -rn "ag-\|hm-" app --include=*.tsx` não achar uso. `.ar-*` fica: é do jogador.
- [ ] **Step 7: Rodar** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 8: Conferir na tela.** Buscar com acento, `%`, emoji e 60 letras; "Ver no dia" abre o período certo com a reserva escolhida, também sem JavaScript; com um motivo escrito, sair da aba por 1 minuto e voltar mantém tudo.
- [ ] **Step 9: Commit** `feat(agenda): busca por jogador e atualização ao voltar para a aba`

---

## Etapa 3: Quadras

### Task 11: As quadras vistas de cima, e o QR na Arena

**Agente:** `web`

**Files:**
- Create: `app/painel/quadras/textos.ts`, `app/painel/quadras/planta.tsx`, `app/painel/arena/qr.tsx`
- Modify: `app/painel/quadras/page.tsx`, `app/painel/arena/page.tsx`, `app/painel/painel.css`, `app/globals.css` (`.qd-*`, `.cartao-com-capa`, `.capa-quadra`)
- Test: Create `tests/quadras-textos.test.ts`

**Interfaces:**
- Consumes: `estadoDaCamera`, `CAMERA_POR_EXTENSO`, `QuadraComCamera` (4); `aPartirDe`, `desde` (4); `listarQuadras`; `emOrdemDeNome` (6).
- Produces: `tituloDasQuadras(quadras: QuadraComCamera[], agora: Date): { titulo: string; linha: string }`; `cameraEmQuadras(q: QuadraComCamera, agora: Date): string`; `botaoEmQuadras(q: QuadraComCamera): string`; `linhaDaQuadra(q: { esporte: string; aPartirDe: number | null; porHora: boolean }): string`; `PlantaDaQuadra({ tipo, estado }: { tipo: TipoDeQuadra; estado: EstadoCamera })`; `QrDaArena({ arena, slug }: { arena: string; slug: string | null })`.

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { botaoEmQuadras, cameraEmQuadras, linhaDaQuadra, tituloDasQuadras } from "@/app/painel/quadras/textos";

const AGORA = new Date("2027-01-14T22:20:00Z"), VISTO = new Date("2027-01-14T19:12:00Z");
const quadra = (nome: string, camera: { online: boolean; vistoEm: Date | null } | null, botoesAtivos = 1) => ({ id: nome, nome, camera, botoesAtivos });
const NO_AR = quadra("Campo 1", { online: true, vistoEm: AGORA });
const PARADA = quadra("Campo 2", { online: false, vistoEm: VISTO });
const SEM_BOTAO = quadra("Campo 3", { online: false, vistoEm: VISTO }, 0);
const NUNCA = quadra("Campo 4", { online: false, vistoEm: null });
const SEM_CAMERA = quadra("Padel 1", null, 0);

test.each([
  ["todas no ar", [NO_AR, NO_AR, NO_AR, SEM_CAMERA], "3 câmeras no ar", "Todas as câmeras instaladas estão gravando."],
  ["uma sem sinal", [NO_AR, NO_AR, PARADA, SEM_BOTAO], "2 câmeras no ar, 1 sem sinal", "Campo 2 sem sinal desde 16h12. Confira a tomada e a internet da câmera."],
  ["várias sem sinal", [NO_AR, PARADA, PARADA], "1 câmera no ar, 2 sem sinal", "Confira a tomada e a internet das câmeras sem sinal."],
  ["nenhuma no ar", [PARADA], "Nenhuma câmera no ar", "Campo 2 sem sinal desde 16h12. Confira a tomada e a internet da câmera."],
  ["uma ainda não grava", [NO_AR, NO_AR, SEM_BOTAO], "2 câmeras no ar", "Campo 3 ainda não grava lances. Fale com a Strukti."],
  ["só as que não gravam", [SEM_BOTAO, NUNCA], "Nenhuma câmera no ar", "2 quadras ainda não gravam lances. Fale com a Strukti."],
  ["nenhuma câmera", [SEM_CAMERA], "Nenhuma câmera instalada", "A Strukti instala a câmera e o botão que gravam os lances."],
  ["nenhuma quadra", [], "Nenhuma quadra cadastrada", "A Strukti cadastra as quadras da sua arena."],
])("título: %s", (_, quadras, titulo, linha) => {
  expect(tituloDasQuadras(quadras, AGORA)).toEqual({ titulo, linha });
});

test("câmera, botão e linha de cada quadra", () => {
  expect([NO_AR, PARADA, SEM_BOTAO, NUNCA, SEM_CAMERA].map((q) => cameraEmQuadras(q, AGORA)))
    .toEqual(["Câmera no ar", "Câmera sem sinal desde 16h12", "Câmera instalada", "Câmera ainda não conectou", "Sem câmera"]);
  expect([NO_AR, { ...NO_AR, botoesAtivos: 2 }, PARADA, NUNCA, SEM_BOTAO].map(botaoEmQuadras))
    .toEqual(["1 botão instalado", "2 botões instalados", "O botão não salva lances sem a câmera", "O botão não salva lances sem a câmera", "Sem botão de replay"]);
  const linha = (esporte: string, aPartirDe: number | null, porHora = false) => linhaDaQuadra({ esporte, aPartirDe, porHora });
  expect([linha("Society", 14000), linha("", 14000, true), linha("Society", null), linha("", null)])
    .toEqual(["Society, a partir de R$ 140", "A partir de R$ 140/h", "Society. Sem horários, não recebe reservas", "Sem horários, não recebe reservas"]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/quadras-textos.test.ts` → FAIL: `textos.ts` não existe.
- [ ] **Step 3: Implementar** `textos.ts` e rodar → PASS.
- [ ] **Step 4: Tela.** `Abertura` com título e linha; um `<article>` por quadra, em ordem de nome. `PlantaDaQuadra` é o `svg.planta-desenho` do desenho: piso, e a luz ciano acesa, vermelha tracejada ou nenhuma. O link do nome cobre o bloco inteiro; "Criar horários" (`/painel/quadras/<id>#horarios`) fica por cima dele. Nota do fim com o texto do spec.
- [ ] **Step 5: QR.** `QrDaArena`, com `ImprimirQr` e a folha de hoje, muda de `quadras/page.tsx` para `arena/qr.tsx` e entra no fim da Arena, sem mudar texto nem estilo; as outras partes da Arena ganham `nao-imprimir`. Saem `.qd-*`, `.cartao-com-capa` e `.capa-quadra`, depois de `grep -rnE "qd-|cartao-com-capa|capa-quadra" app --include=*.tsx` não achar uso. Nas regras que dividem seletor com `.rv-cartao`, sai só o `.cartao-com-capa`: o outro é de Minhas reservas.
- [ ] **Step 6: Rodar** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 7: Conferir na tela.** Câmera sem botão ativo sem nenhum vermelho; 1, 3 e 10 quadras; nome de 60 letras; imprimir a Arena sai só com a folha.
- [ ] **Step 8: Commit** `feat(painel): quadras vistas de cima com a luz da câmera`

---

## Etapa 4: Uma quadra

### Task 12: Capa do lance

**Agente:** `backend`

**Files:**
- Modify: `app/lib/painel.ts:24-31` (`ClipePainel`) e `clipesDoPainel`
- Test: Modify `tests/painel.test.ts` ("clipesDoPainel traz todos os status…")

**Interfaces:**
- Produces: `ClipePainel` ganha `capa: string | null`, o endereço assinado de `chaveDaCapa(arenaId, id)`, só quando `url` também existe. Pode apontar para uma imagem que não existe (lance antigo): a tela trata.

- [ ] **Step 1: Teste que falha.** Dentro do `for` que já confere `url`:

```ts
expect(c.capa).toBe(c.url === null ? null : `https://r2.exemplo/clipes/${s.a.id}/${c.id}.jpg?assinado`);
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/painel.test.ts` → FAIL: `capa` é `undefined`.
- [ ] **Step 3: Implementar** e rodar → PASS, com `npm run typecheck`.
- [ ] **Step 4: Commit** `feat(clipes): capa assinada na lista do dono`

### Task 13: Abertura da quadra e a semana

**Agente:** `web`

**Files:**
- Create: `app/painel/quadras/[id]/semana.ts`
- Modify: `app/painel/cameras.ts`, `app/painel/quadras/[id]/page.tsx`, `app/painel/quadras/[id]/horarios.tsx`, `app/painel/painel.css`
- Test: Create `tests/quadra-abertura.test.ts`, `tests/quadra-semana.test.ts`

**Interfaces:**
- Consumes: `CenaParada`, `posicoesDaCena` (8); `linhaDaQuadra` (11); `dasAs`, `momento`, `plural` (4); `avisoReservas`, `precoParaCampo`, `valorHora` (`horarios-apresentacao.ts`); `editarHorarioAction`, `apagarHorarioAction`.
- Produces, em `cameras.ts`: `cameraNaQuadra(q: Pick<QuadraComCamera, "camera" | "botoesAtivos">, agora: Date): { texto: string; detalhe: string | null; ajuda: string | null }`; `botaoNaQuadra(botoes: { vistoEm: Date | null; revogadoEm: Date | null }[], agora: Date): { texto: string; detalhe: string | null }`.
- Produces, em `semana.ts`: `ORDEM_DIAS: number[]` (segunda a domingo); `lerSemana(v: string | string[] | undefined, hoje: number): number`; `eixoDaSemana(hs: HorarioComId[]): { de: number; ate: number } | null`; `semanaEmSequencia(hs: HorarioComId[]): boolean`; `textoContagem(n: number): string`; `precoInicial(hs: HorarioComId[]): { aPartirDe: number | null; porHora: boolean }`; `conferirHorario(h: { diaSemana: number; inicio: number; fim: number; precoCentavos: number }, doDia: HorarioComId[], ignorarId?: string): { campo: "inicio" | "fim" | "preco"; erro: string } | null`.
- `HorariosDaQuadra` mantém as propriedades de hoje e ganha `nome: string` e `tipo: TipoDeQuadra`, para a barra dizer a quadra; `diaInicial` passa a vir de `lerSemana`.

- [ ] **Step 1: Testes que falham.** `tests/quadra-abertura.test.ts`:

```ts
import { expect, test } from "vitest";
import { botaoNaQuadra, cameraNaQuadra } from "@/app/painel/cameras";

const AGORA = new Date("2027-01-14T22:20:00Z"), VISTO = new Date("2027-01-14T19:12:00Z");
const camera = (online: boolean, vistoEm: Date | null, botoesAtivos = 1) => cameraNaQuadra({ camera: { online, vistoEm }, botoesAtivos }, AGORA);

test("câmera na abertura da quadra", () => {
  expect(camera(true, AGORA)).toEqual({ texto: "Câmera no ar", detalhe: "vista há menos de 1 min", ajuda: null });
  expect(camera(false, VISTO)).toEqual({ texto: "Câmera sem sinal", detalhe: "vista hoje às 16h12", ajuda: "Sem a câmera, o botão não salva lances. Confira a tomada e a internet da câmera. Se não voltar, chame a Strukti." });
  expect(camera(false, VISTO, 0)).toEqual({ texto: "Câmera instalada", detalhe: null, ajuda: "Esta quadra ainda não grava lances. Falta o botão, que a Strukti instala." });
  expect(camera(false, null).ajuda).toBe("Esta quadra ainda não grava lances. A câmera ainda não conectou. Fale com a Strukti.");
  expect(cameraNaQuadra({ camera: null, botoesAtivos: 0 }, AGORA).ajuda).toBe("Esta quadra ainda não grava lances. A Strukti instala a câmera e o botão.");
});

test("botão: vale o aperto mais recente entre os ativos", () => {
  const b = (vistoEm: Date | null, revogadoEm: Date | null = null) => ({ vistoEm, revogadoEm });
  expect(botaoNaQuadra([b(VISTO), b(new Date("2027-01-14T22:12:00Z")), b(AGORA, AGORA)], AGORA)).toEqual({ texto: "Botão", detalhe: "último aperto hoje às 19h12" });
  expect(botaoNaQuadra([b(null)], AGORA)).toEqual({ texto: "Botão", detalhe: "nunca apertado" });
  expect(botaoNaQuadra([b(AGORA, AGORA)], AGORA)).toEqual({ texto: "Sem botão de replay", detalhe: null });
});
```

`tests/quadra-semana.test.ts`:

```ts
import { expect, test } from "vitest";
import { conferirHorario, eixoDaSemana, lerSemana, precoInicial, semanaEmSequencia, textoContagem } from "@/app/painel/quadras/[id]/semana";

const h = (inicio: number, fim: number, precoCentavos = 14000) => ({ id: `${inicio}`, diaSemana: 4, inicio, fim, precoCentavos });

test("dia da semana da URL, contagem e horas da semana", () => {
  expect([lerSemana("0", 4), lerSemana("6", 4), lerSemana("7", 4), lerSemana("x", 4), lerSemana(undefined, 4), lerSemana(["2", "3"], 4)]).toEqual([0, 6, 4, 4, 4, 2]);
  expect([textoContagem(12), textoContagem(1), textoContagem(0)]).toEqual(["12 horários", "1 horário", "Fechado"]);
  expect([eixoDaSemana([h(450, 510), h(1290, 1350)]), eixoDaSemana([])]).toEqual([{ de: 420, ate: 1380 }, null]);
  expect([semanaEmSequencia([h(420, 480), h(1320, 1380)]), semanaEmSequencia([h(420, 465), h(1320, 1380)]), semanaEmSequencia([])]).toEqual([false, true, false]);
});

test("\"a partir de\" igual ao da lista: o menor preço, e por hora só quando todos duram 1 hora", () => {
  expect(precoInicial([h(420, 480), h(1080, 1140, 22000)])).toEqual({ aPartirDe: 14000, porHora: true });
  expect(precoInicial([h(420, 480), h(1080, 1170, 9000)])).toEqual({ aPartirDe: 9000, porHora: false });
  expect(precoInicial([])).toEqual({ aPartirDe: null, porHora: false });
});

test("erro no próprio campo", () => {
  const doDia = [h(1080, 1140)];
  expect(conferirHorario(h(1080, 1140), doDia, "1080")).toBeNull();
  expect(conferirHorario(h(1110, 1170), doDia)).toEqual({ campo: "inicio", erro: "Bate com o horário das 18h às 19h. Mude o início ou o fim." });
  expect(conferirHorario(h(1140, 1140), doDia)).toEqual({ campo: "fim", erro: "O fim precisa ser depois do início." });
  expect(conferirHorario(h(1140, 1150), doDia)).toEqual({ campo: "fim", erro: "Cada horário dura de 15 minutos a 12 horas." });
  expect(conferirHorario(h(1140, 1200, 0), doDia)).toEqual({ campo: "preco", erro: "Preço fora do limite permitido." });
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/quadra-abertura.test.ts tests/quadra-semana.test.ts` → FAIL: as funções não existem.
- [ ] **Step 3: Implementar** as duas partes e rodar → PASS. Em `conferirHorario`, a ordem é fim, duração, choque e preço; em `semanaEmSequencia`, o corte é 5,5% do eixo.
- [ ] **Step 4: Abertura.** `LinkVoltar` "Quadras", nome, `linhaDaQuadra({ esporte, ...precoInicial(horarios) })` e `CenaParada` com câmera e botão nas posições de `posicoesDaCena`; no celular, os dois em lista embaixo do nome. `botoesAtivos` são os botões sem `revogadoEm`. A ajuda aparece como aviso, vermelho só em "sem sinal". A ordem da página passa a ser: Horários e preços (`id="horarios"`), Fotos, Quadra, Clipes, Câmera e Botões.
- [ ] **Step 5: Semana.** Marcação `.semana` do desenho. Computador: sete linhas com contagem, régua e preço. Celular: abas `<a href="?semana=<n>#horarios">`, trocadas na hora com JavaScript, e só o dia escolhido. Semana vazia com o texto do spec.
- [ ] **Step 6: Barra de edição.** A `.pn-barra` da tarefa 9 com a miniatura, o nome da quadra, "Quinta, das 18h às 19h", Início, Fim, Preço, "Salvar" e "Apagar". `conferirHorario` roda a cada tecla; o erro fica no próprio campo (`aria-invalid`, `aria-describedby`) e "Salvar" espera. Campos com estado próprio, porque o React 19 limpa o formulário depois da ação. Mostra `avisoReservas`. "Apagar" troca a barra pela pergunta do spec, com "Apagar" e "Manter". Deu certo: a barra fecha, a mensagem do servidor aparece com `role="status"` e o foco volta ao horário, ou ao nome do dia se ele foi apagado.
- [ ] **Step 7: Rodar** `npx vitest run tests/quadra-abertura.test.ts tests/quadra-semana.test.ts tests/horarios-apresentacao.test.ts tests/estilos-painel.test.ts` e `npm run typecheck` → PASS. Função de `horarios-apresentacao.ts` que ficou sem uso sai com o seu teste.
- [ ] **Step 8: Conferir na tela.** Os cinco estados da câmera; "Criar horários" da Agenda abre no dia certo; horários de 15 minutos; editar até 24h; editar e apagar só com o teclado; teclado do celular aberto com o campo e "Salvar" à vista.
- [ ] **Step 9: Commit** `feat(quadra): semana inteira de horários e estado da câmera na abertura`

### Task 14: "Novo horário" e "Copiar um dia"

**Agente:** `web`

**Files:**
- Create: `app/painel/lateral.tsx`
- Modify: `app/painel/quadras/[id]/semana.ts`, `app/painel/quadras/[id]/horarios.tsx`, `app/painel/painel.css`, `app/globals.css` (`.hr-*`)
- Test: Create `tests/quadra-novo-horario.test.ts`

**Interfaces:**
- Consumes: `gerarFixos`, `separarChoques`, `minutosDeTexto`, `DURACOES_FIXOS` (`app/lib/horarios.ts`); `criarFixosAction`, `criarHorarioAction`, `copiarDiaAction`; `conferirHorario` (13).
- Produces: `sugestaoDeHorario(doDia: HorarioComId[]): { das: string; ate: string; duracao: number; preco: string }`; `previaDoLote(e: { diaSemana: number; das: string; ate: string; duracao: number }, doDia: HorarioComId[]): { itens: { texto: string; bate: boolean }[]; criar: number; aviso: string | null; botao: string }`; `PainelLateral({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode })`.

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { previaDoLote, sugestaoDeHorario } from "@/app/painel/quadras/[id]/semana";

const h = (inicio: number, fim: number, precoCentavos = 14000) => ({ id: `${inicio}`, diaSemana: 4, inicio, fim, precoCentavos });

test("sugestão: primeiro vão a partir das 8h, com duração e preço do primeiro horário do dia", () => {
  expect(sugestaoDeHorario([])).toEqual({ das: "08:00", ate: "13:00", duracao: 60, preco: "" });
  expect(sugestaoDeHorario([h(480, 540), h(540, 600), h(840, 900, 22000)])).toEqual({ das: "10:00", ate: "14:00", duracao: 60, preco: "140,00" });
  expect(sugestaoDeHorario([h(480, 570, 21000), h(630, 720)])).toEqual({ das: "12:00", ate: "17:00", duracao: 90, preco: "210,00" });
  expect(sugestaoDeHorario([h(420, 520)])).toEqual({ das: "08:40", ate: "13:40", duracao: 60, preco: "140,00" }); // 1h40 não está nas durações
  expect(sugestaoDeHorario([h(480, 1080), h(1080, 1440)])).toEqual({ das: "", ate: "", duracao: 60, preco: "140,00" });
});

test("prévia do lote risca o que bate e conta o que cria", () => {
  const previa = (das: string, ate: string, doDia = [h(960, 1020)]) => previaDoLote({ diaSemana: 4, das, ate, duracao: 60 }, doDia);
  expect(previa("14:00", "19:00")).toEqual({
    itens: [["14h às 15h", false], ["15h às 16h", false], ["16h às 17h", true], ["17h às 18h", false], ["18h às 19h", false]].map(([texto, bate]) => ({ texto, bate })),
    criar: 4, aviso: "1 horário bate com outro que já existe e não será criado.", botao: "Criar 4 horários",
  });
  expect(previa("16:00", "18:00", [h(960, 1080)])).toMatchObject({ criar: 0, aviso: "2 horários batem com outros que já existem e não serão criados.", botao: "Nenhum horário para criar" });
  expect(previa("23:00", "00:00")).toMatchObject({ criar: 1, aviso: null, botao: "Criar 1 horário" });
  expect(previa("", "19:00")).toEqual({ itens: [], criar: 0, aviso: null, botao: "Nenhum horário para criar" });
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/quadra-novo-horario.test.ts` → FAIL: as funções não existem.
- [ ] **Step 3: Implementar** e rodar → PASS. O vão procurado tem o maior entre 60 minutos e a duração, a partir das 8h; o "até" para no próximo horário ou 5 horas depois.
- [ ] **Step 4: Painel lateral.** `PainelLateral` sai de `horarios.tsx` com o comportamento de hoje (foco preso, fundo `inert`, Esc) e classes `.pn-sombra` (`z-index: 400`, como a `.hr-sombra`) e `.pn-lateral`; ao fechar, o foco volta ao botão que abriu. "Novo horário": abas "Vários de uma vez" (primeira) e "Um horário"; escolha do dia, começando no dia aberto; trocar o dia refaz a sugestão enquanto nada foi digitado; durações 30, 45, 60, 90 e 120 minutos; prévia, aviso e botão de `previaDoLote`, com o botão apagado quando `criar` é 0. "Copiar um dia": "Copiar de", "Copiar para" com os outros seis, a frase do spec e "Copiar horários".
- [ ] **Step 5: Limpar** `.hr-*` do `globals.css`, depois de `grep -rn "hr-" app --include=*.tsx` não achar uso.
- [ ] **Step 6: Rodar** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 7: Conferir na tela.** Dia vazio, dia cheio e dia com vão no meio; criar 5 e pular 1; copiar para dois dias; tela inteira no celular; Esc devolve o foco.
- [ ] **Step 8: Commit** `feat(quadra): criar vários horários já com sugestão e copiar um dia`

### Task 15: Fotos, nome e esporte

**Agente:** `web`

**Files:**
- Create: `app/painel/confirmar.tsx`, `app/painel/fotos/acoes.ts`, `app/painel/fotos/envio.ts`, `app/painel/fotos/galeria.tsx`
- Modify: `app/painel/fotos/fotos.tsx`, `app/painel/quadras/[id]/precos.tsx`, `app/painel/quadras/[id]/page.tsx`, `app/painel/painel.css`
- Test: Create `tests/quadra-fotos.test.ts`

**Interfaces:**
- Consumes: `enviarFotosAction`, `apagarFotoAction`, `moverFotoAction`, `capaFotoAction` e os campos de formulário de hoje.
- Produces: `acoesDaFoto(indice: number, total: number): { capa: boolean; antes: boolean; depois: boolean }`; `useEnvioDeFotos(p: { quadraId: string | null; vagas: number; enviar: AcoesFotos["enviar"]; arenaId?: string }): { acaoForm: (f: FormData) => void; campo: RefObject<HTMLInputElement | null>; montado: boolean; enviando: boolean; progresso: { atual: number; total: number } | null; resultado: { erro: string | null; enviadas: number } | null; enviarEscolhidas(arquivos: File[]): Promise<void> }`, tudo o que hoje mora em `FotosDoDono`, com `vagas = Math.max(0, max - fotos.length)`; `GaleriaDoDono({ quadraId, fotos, max, armazenamento, rotulo }: { quadraId: string | null; fotos: { id: string }[]; max: number; armazenamento: boolean; rotulo: string })`; `PedirConfirmacao({ acao, campos, rotulo, rotuloAcessivel, pergunta, confirmar }: { acao: (e: { erro: string | null }, f: FormData) => Promise<{ erro: string | null }>; campos: Record<string, string>; rotulo: string; rotuloAcessivel?: string; pergunta: string; confirmar: string })`.

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import { acoesDaFoto } from "@/app/painel/fotos/acoes";

test("a capa não vira capa, e as pontas não passam da ponta", () => {
  expect([0, 1, 2].map((i) => acoesDaFoto(i, 3))).toEqual([{ capa: false, antes: false, depois: true }, { capa: true, antes: true, depois: true }, { capa: true, antes: true, depois: false }]);
  expect(acoesDaFoto(0, 1)).toEqual({ capa: false, antes: false, depois: false });
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/quadra-fotos.test.ts` → FAIL: `acoes.ts` não existe.
- [ ] **Step 3: Implementar** `acoes.ts` e rodar → PASS.
- [ ] **Step 4: Envio comum.** Mover o envio para `envio.ts` sem mudar marcação, textos nem limites de `FotosDoDono`: a tela de fotos do `/admin` tem que ficar idêntica, conferida antes e depois.
- [ ] **Step 5: Galeria e confirmação.** `PedirConfirmacao` é um `<details>`, como o `Confirmar` de hoje (que fica para o `/admin`), com "Manter" para fechar. Galeria: "3 de 6", marca "Capa" na primeira, "Adicionar foto" enquanto couber. Com JavaScript, tocar numa foto abre as ações dela numa faixa; sem, elas ficam embaixo de cada foto. Apagar pergunta "Apagar a foto 2? Não dá para desfazer."
- [ ] **Step 6: Nome e esporte.** Os dois editáveis (60 e 40 letras), "Salvar nome e esporte", mensagens de hoje, texto digitado mantido quando dá erro. No computador, ao lado das fotos.
- [ ] **Step 7: Rodar** `npx vitest run tests/quadra-fotos.test.ts tests/fotos-envio.test.ts tests/fotos-reduzir.test.ts tests/estilos-painel.test.ts` e `npm run typecheck` → PASS.
- [ ] **Step 8: Conferir na tela.** Enviar, virar capa, mover e apagar, com e sem JavaScript; limite de 6; foto grande demais.
- [ ] **Step 9: Commit** `feat(quadra): galeria de fotos com ações por foto`

### Task 16: Lances gravados e dados do equipamento

**Agente:** `web`

**Files:**
- Create: `app/painel/quadras/[id]/lance.ts`, `app/painel/quadras/[id]/lances.tsx`
- Modify: `app/painel/quadras/[id]/page.tsx`, `app/painel/painel.css`
- Test: Create `tests/quadra-lances.test.ts`

**Interfaces:**
- Consumes: `ClipePainel.capa` (12); `PedirConfirmacao` (15); `VideoClipe({ url, rotulo, autoPlay })` (`app/a/[slug]/video-clipe.tsx`); `formatarDuracao`, `formatarHorario`, `textoStatus`.
- Produces: `textosDoLance(c: Pick<ClipePainel, "recebidoEm" | "status" | "motivo" | "duracao">, agora: Date): { quando: string; duracao: string; situacao: string | null; motivo: string | null; apagar: boolean }`.

- [ ] **Step 1: Teste que falha**

```ts
import { expect, test } from "vitest";
import type { ClipePainel } from "@/app/lib/painel";
import { textosDoLance } from "@/app/painel/quadras/[id]/lance";

const AGORA = new Date("2027-01-14T22:20:00Z");
const lance = (status: ClipePainel["status"], motivo: string | null = null) =>
  textosDoLance({ recebidoEm: new Date("2027-01-14T22:12:00Z"), status, motivo, duracao: 30 }, AGORA);

test("situação só quando não é pronto; na fila e processando não apagam", () => {
  expect(lance("pronto")).toEqual({ quando: "Hoje às 19h12", duracao: "30 s", situacao: null, motivo: null, apagar: true });
  expect(lance("falhou", "câmera offline")).toMatchObject({ situacao: "Falhou", motivo: "Motivo: câmera offline", apagar: true });
  expect(lance("parcial", "ignorado")).toMatchObject({ situacao: "Parcial", motivo: null, apagar: true });
  expect([lance("pendente"), lance("processando")]).toMatchObject([{ situacao: "Na fila", apagar: false }, { situacao: "Processando", apagar: false }]);
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/quadra-lances.test.ts` → FAIL: `lance.ts` não existe.
- [ ] **Step 3: Implementar** e rodar → PASS.
- [ ] **Step 4: Lista.** O servidor manda os textos prontos. A capa é um link para o vídeo; com JavaScript, ela troca de lugar com o `VideoClipe` ali mesmo, um aberto por vez, e nenhum vídeo carrega antes disso. `<img alt="">` com `loading="lazy"` sobre fundo neutro: capa que não existe não deixa ícone quebrado. Pergunta: "Apagar o lance? O vídeo é apagado de vez. Não dá para desfazer." "Atualizar lista", vazio e "Vídeos indisponíveis no momento." com os textos do spec.
- [ ] **Step 5: Dados do equipamento.** `<details>` fechado no fim: nome e SN da câmera; de cada botão, "Criado em", "Último aperto" (ou "nunca") e, se for o caso, "Revogado em". As seções antigas de Câmera e Botões saem.
- [ ] **Step 6: Rodar** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 7: Conferir na tela.** As cinco situações; abrir dois vídeos seguidos; apagar com e sem JavaScript; sem R2 configurado; o jogador continua vendo os lances dele como antes.
- [ ] **Step 8: Commit** `feat(quadra): lances com capa e dados do equipamento`

---

## Etapa 5: Arena

### Task 17: Arena

**Agente:** `web`

**Files:**
- Modify: `app/painel/arena/page.tsx`, `app/painel/arena/formulario.tsx`, `app/painel/arena/actions.ts:25`, `app/painel/arena/qr.tsx`, `app/painel/imprimir-qr.tsx`, `app/painel/painel.css`
- Test: Modify `tests/painel-caminhos.test.ts`

**Interfaces:**
- Consumes: `Abertura` (3); `QrDaArena` (11); `GaleriaDoDono` (15); `MapinhaArena`; `salvarArenaAction`.

- [ ] **Step 1: Teste que falha**

```ts
test("salvar a arena recarrega o painel inteiro: o nome novo aparece no topo", () => {
  expect(readFileSync("app/painel/arena/actions.ts", "utf8")).toContain('revalidatePath("/painel", "layout")');
});
```

- [ ] **Step 2: Rodar.** `npx vitest run tests/painel-caminhos.test.ts` → FAIL: a ação não recarrega nada.
- [ ] **Step 3: Implementar** depois do `if (!r.ok)` (erro não recarrega) e rodar → PASS.

> **Feito na etapa 1** (Steps 1 a 3): sem isso, salvar mostrava os dados antigos, e salvar de novo gravava os antigos. O `<select>` da UF também ganhou `key`, porque o React só lê o `defaultValue` dele na montagem.

- [ ] **Step 4: Dados e mapa.** `Abertura` com o nome da arena e a linha do spec. Grade de 6 colunas do desenho: nome 6; rua 4 e número 2; bairro 3 e CEP 3; cidade 4 e UF 2 (a lista de hoje). Mapa ao lado no computador, embaixo no celular, com "É aqui que a arena aparece para os jogadores."; sem coordenada, só "Salve o endereço para a arena aparecer no mapa." "Salvar arena" e as três mensagens de hoje. Campos com estado próprio: erro não apaga o que foi digitado.
- [ ] **Step 5: QR e fotos.** A folha de hoje, com o mesmo texto, endereço e assinatura; ao lado, as duas frases do spec e "Imprimir QR code". Fotos com `GaleriaDoDono`, "3 de 10". As regras de impressão do `globals.css` continuam valendo para `.folha-qr`.
- [ ] **Step 6: Rodar** `npm test` e `npm run typecheck` → PASS.
- [ ] **Step 7: Conferir na tela.** Endereço sem coordenada; salvar com CEP errado; imprimir (pré-visualização: só a folha, uma página); "Sair da conta" no celular; teclado e leitor de tela no formulário.
- [ ] **Step 8: Commit** `feat(arena): dados com mapa ao lado, QR e fotos`

### Task 18: Conferência final

**Agente:** a sessão principal (`docs/` não é pasta de nenhum agente, e o Step 4 é com o dono do projeto), com leitura final do `revisao`

**Files:**
- Modify: `docs/ESTADO.md:29,50`

- [ ] **Step 1: Sobras.** `grep -rn "painel/reservas" app` acha só a página que leva ao endereço novo; nenhuma classe antiga sem uso (`ag-`, `hm-`, `hr-`, `qd-`) no `globals.css`.
- [ ] **Step 2: Máquina.** `npm test`, `npm run typecheck` e `npm run build` → tudo passa.
- [ ] **Step 3: Aceite do spec,** item por item, anotando o que foi visto em cada um: larguras e temas; primeira tela nas quatro horas; câmera sem botão ativo sem vermelho; sem JavaScript; só com o teclado; 1, 3 e 10 quadras; horário tomado durante a escolha; impressão; `/`, `/a/<arena>`, `/minhas-reservas` e `/admin` iguais às capturas da tarefa 3.
- [ ] **Step 4: Celular de verdade,** com o dono do projeto: iPhone e Android, teclado aberto com o campo de motivo e o botão à vista. Sem aparelho, dizer que ficou sem conferir.
- [ ] **Step 5: `docs/ESTADO.md`** com os caminhos e as telas novas.
- [ ] **Step 6: Commit** `docs(painel): estado do painel novo`
