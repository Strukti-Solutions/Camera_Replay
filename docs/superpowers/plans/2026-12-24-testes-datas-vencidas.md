# Testes com data vencida

## Causa

Os testes de reserva e pagamento passam ao código um "agora" fixo em 09/11/2026, mas parte das regras compara com o `now()` do banco (`segura_ate > now()` em `reservas.ts` e `pagamentos.ts`, `fim > now()` em `jogadores.ts`). No PGlite esse `now()` é o relógio real. Desde 09/11/2026, a reserva segurada nasce vencida e a "futura" já passou.

O inverso também acontece: em "segurada vencida não ocupa e vira expirada", o prazo é gravado com o `now()` do banco e o limite de reservas compara com o "agora" do teste. A vencida contava como ativa, e a reserva seguinte caía no limite de 2 por arena.

O código do app está certo: em produção os dois relógios marcam a hora real.

## O que muda

Só `tests/reservas.test.ts`, `tests/pagamentos.test.ts`, `tests/estorno.test.ts` e `tests/webhook-asaas.test.ts`. O "agora" e as datas em volta dele passam de 2026 para 2099, ano com o mesmo calendário (09/11 é segunda nos dois).

Continuam em 2026:

- `2026-10-01` e `2026-10-02`, das reservas passadas: algumas são comparadas com o relógio real e precisam estar no passado de verdade.
- `2026-02-30`, que testa uma data inexistente.

## Aceite

- `npm test` e `npm run typecheck` passam.
- Os quatro arquivos também passam com o relógio do processo adiantado em anos.
- Nenhum arquivo além desses quatro testes e deste plano muda.
