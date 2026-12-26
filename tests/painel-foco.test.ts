import { expect, test } from "vitest";
import { mostrarPorInteiro } from "@/app/painel/foco";

// O dedo e o mouse também dão foco: se a faixa andasse nessa hora, o toque cairia na opção ao lado.
test("a faixa só rola até a opção inteira para quem usa o teclado", () => {
  const rolagens: unknown[] = [];
  const focar = (peloTeclado: boolean) =>
    mostrarPorInteiro({
      target: { matches: (s: string) => s === ":focus-visible" && peloTeclado, scrollIntoView: (o: unknown) => rolagens.push(o) },
    } as never);
  focar(false);
  expect(rolagens).toEqual([]);
  focar(true);
  expect(rolagens).toEqual([{ block: "nearest", inline: "nearest", behavior: "instant" }]);
});
