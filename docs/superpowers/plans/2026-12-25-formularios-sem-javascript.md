# Formulários sem JavaScript em todo o site

## Causa

Quem enviava um formulário do site sem JavaScript, ou antes de ele terminar de carregar, via um erro 500. Valia para todos: entrar, criar conta, esqueci a senha, redefinir senha, minha conta, reservar, cancelar e o admin.

O site mandava `Referrer-Policy: no-referrer`. Com ela, o navegador envia `Origin: null` nesse tipo de envio, e o Next 15.5.26 faz `new URL("null")`, que quebra antes de a ação rodar. Com o JavaScript carregado o envio é um `fetch`, que leva a origem certa, e por isso o erro só aparece em rede lenta.

O painel do dono já saiu desse erro na etapa 1, com `same-origin` em `/painel/*`.

## O que muda

- `next.config.ts`: a regra geral passa de `no-referrer` para `same-origin`. Outros sites continuam sem receber o endereço da página. Quem passa a receber é o próprio site. A regra só do painel sai, porque a geral já vale para ele.
- `/redefinir-senha` ganha regra própria, `strict-origin`. O link do e-mail leva o token no endereço; com essa regra o formulário funciona e o token não sai no `Referer`, nem em pedidos ao próprio site. O `referrer` do `metadata` da página sai, porque ganharia do cabeçalho.

## Aceite

- Nenhuma página manda `no-referrer`, nem por cabeçalho nem por `metadata`. O teste lê todas as páginas de `app/`, então página nova entra na conta.
- Na versão final e sem JavaScript, os formulários da lista acima respondem. O caminho criar conta, reservar, cancelar e apagar a conta vai até o fim.
- Outro site não recebe endereço nenhum. De `/redefinir-senha` recebe só a origem, sem o token.
- `npm test`, `npm run typecheck` e `npm run build` passam.
