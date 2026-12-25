// A agenda morava em /painel/reservas. Links salvos e e-mails já enviados abrem o
// mesmo dia em /painel: os parâmetros passam como vieram, e a agenda confere cada um.
export function caminhoDaAgenda(params: Record<string, string | string[] | undefined>): string {
  const q = new URLSearchParams();
  for (const [nome, valor] of Object.entries(params)) for (const v of [valor ?? []].flat()) q.append(nome, v);
  const s = q.toString();
  return s ? `/painel?${s}` : "/painel";
}
