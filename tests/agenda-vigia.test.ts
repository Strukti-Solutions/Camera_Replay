import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { vigiarAba } from "@/app/painel/agenda/vigia";

beforeEach(() => vi.useFakeTimers({ now: new Date("2027-01-14T22:20:00Z") }));
afterEach(() => vi.useRealTimers());

// `rede` é o que cada pergunta responde, em ordem; depois do último, tem rede.
function abrir({ escondida = false, rede = [] as (boolean | Promise<boolean>)[] } = {}) {
  const atualizar = vi.fn(), pergunta = vi.fn();
  const aba = vigiarAba({
    escondida,
    atualizar,
    temRede: async () => {
      pergunta();
      return rede.shift() ?? true;
    },
  });
  const passar = (segundos: number) => vi.advanceTimersByTimeAsync(segundos * 1000);
  const ficarFora = async (segundos: number) => {
    aba.saiu();
    await passar(segundos);
    aba.voltou();
    await passar(0);
  };
  return { aba, atualizar, pergunta, passar, ficarFora };
}

test("quem volta depois de 1 minuto recebe a agenda nova, uma vez só", async () => {
  const { atualizar, pergunta, ficarFora, aba } = abrir();
  await ficarFora(59);
  expect(pergunta).not.toHaveBeenCalled();
  await ficarFora(60);
  aba.voltou();
  expect(atualizar).toHaveBeenCalledTimes(1);
});

test("sem rede não atualiza: tenta a cada 5 segundos, até a rede voltar", async () => {
  const { aba, atualizar, pergunta, passar, ficarFora } = abrir({ rede: [false, false, true] });
  await ficarFora(60);
  await passar(4);
  expect([pergunta.mock.calls.length, atualizar.mock.calls.length]).toEqual([1, 0]);
  await passar(6);
  expect([pergunta.mock.calls.length, atualizar.mock.calls.length]).toEqual([3, 1]);
  aba.trocouEndereco();
  aba.fechar();
  await passar(60);
  expect([pergunta.mock.calls.length, atualizar.mock.calls.length]).toEqual([3, 1]);
});

test("a tela fechou sem rede: para de perguntar", async () => {
  const { aba, pergunta, passar, ficarFora } = abrir({ rede: [false] });
  await ficarFora(60);
  aba.fechar();
  await passar(60);
  expect(pergunta).toHaveBeenCalledTimes(1);
});

test("o endereço trocou com a agenda nova a caminho: pede de novo, mas só depois da troca, e até ela chegar", async () => {
  const { aba, atualizar, passar, ficarFora } = abrir();
  aba.trocouEndereco();
  await passar(0);
  expect(atualizar).toHaveBeenCalledTimes(0);
  await ficarFora(60);
  aba.trocouEndereco();
  aba.trocouEndereco();
  expect(atualizar).toHaveBeenCalledTimes(1); // pedida na mesma hora, o Next a perde
  await passar(0);
  expect(atualizar).toHaveBeenCalledTimes(2);
  aba.trocouEndereco();
  aba.chegou();
  await passar(0);
  aba.trocouEndereco();
  await passar(0);
  expect(atualizar).toHaveBeenCalledTimes(2);
});

test("a tela apaga durante a pergunta sem rede: vale a primeira saída", async () => {
  let responder = (_tem: boolean) => {};
  const { aba, atualizar, passar, ficarFora } = abrir({ rede: [new Promise((r) => (responder = r))] });
  await ficarFora(1800);
  aba.saiu();
  responder(false);
  await passar(20);
  expect(atualizar).not.toHaveBeenCalled(); // escondida, não pergunta
  aba.voltou();
  await passar(0);
  expect(atualizar).toHaveBeenCalledTimes(1);
});

test("a tela que nasce escondida, na volta de uma ação, já conta como fora", async () => {
  const { aba, atualizar, passar } = abrir({ escondida: true });
  await passar(3600);
  aba.voltou();
  await passar(0);
  expect(atualizar).toHaveBeenCalledTimes(1);
});
