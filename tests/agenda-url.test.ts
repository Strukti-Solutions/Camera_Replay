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
  for (const ruim of ["/painel/reservas?dia=2027-01-15", "/painel/quadras", "//evil.com", "https://evil.com/painel", "/painel?x=<b>", "/painel#x", "/painel/../../x", "/painel?busca=a+b&x=//evil.com", null]) expect(voltaSegura(ruim)).toBe("/painel");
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
