import { CAMPOS_BUSCA, LIMITE_PUBLICO } from "./arenas-publicas";
import type { Db } from "./db";
import { instanteDoMinuto, type Periodo } from "./disponibilidade";
import type { HorarioComId } from "./horarios";
import { normalizar, sqlNorm } from "./texto-busca";

// Quadras do quadro de horários da home. Cruza arenas sem sessão, então segue a
// regra de arenas-publicas.ts: só dado de vitrine. Da câmera sai um booleano (a
// quadra tem replay ou não) e das reservas, só início e fim.

export type QuadraDoQuadro = {
  id: string;
  nome: string;
  esporte: string;
  replay: boolean;
  arena: { nome: string; slug: string; local: string | null };
  horarios: HorarioComId[];
  ocupados: Periodo[];
};

const ALVO = CAMPOS_BUSCA.map((c) => sqlNorm(`a.${c}`)).join(" || E'\n' || ");
const ESPORTE = sqlNorm("q.esporte");
const TEM_REPLAY = `exists (select 1 from botoes b join cameras c on c.id = b.camera_id and c.arena_id = b.arena_id
                             where b.quadra_id = q.id and b.arena_id = q.arena_id and b.revogado_em is null)`;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

// Quadras com horário cadastrado, das arenas ativas, com o que já está tomado
// entre os dias locais `de` e `ate`. Três consultas, seja qual for o tamanho da
// lista. As arenas são as mesmas (até 50) dos cartões da home. A busca casa o nome e o endereço da arena ou o esporte da quadra.
export async function quadrasDoQuadro(
  db: Db,
  f: { de: string; ate: string; busca?: string; esporte?: string; replay?: boolean },
): Promise<QuadraDoQuadro[]> {
  if (!DIA.test(f.de) || !DIA.test(f.ate)) return [];
  const { rows } = await db.query<{
    id: string; nome: string; esporte: string; replay: boolean;
    arena: string; slug: string; bairro: string | null; cidade: string | null;
  }>(
    `with vitrine as (
       select a.* from arenas a
        where a.status_assinatura = 'ativa'
          and ($1 = '' or position($1 in ${ALVO}) > 0
               or exists (select 1 from quadras q where q.arena_id = a.id and position($1 in ${ESPORTE}) > 0))
          and ($2 = '' or exists (select 1 from quadras q where q.arena_id = a.id and ${ESPORTE} = $2))
        order by a.nome, a.id
        limit ${LIMITE_PUBLICO}
     )
     select q.id, q.nome, q.esporte, ${TEM_REPLAY} as replay,
            a.nome as arena, a.slug, a.endereco_bairro as bairro, a.endereco_cidade as cidade
       from quadras q join vitrine a on a.id = q.arena_id
      where ($1 = '' or position($1 in ${ALVO}) > 0 or position($1 in ${ESPORTE}) > 0)
        and ($2 = '' or ${ESPORTE} = $2)
        and (not $3::boolean or ${TEM_REPLAY})
        and exists (select 1 from horarios_quadra h where h.quadra_id = q.id and h.arena_id = q.arena_id)
      order by a.nome, a.id, q.nome, q.id`,
    [normalizar(f.busca), normalizar(f.esporte), f.replay === true],
  );
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [horarios, reservas] = await Promise.all([
    db.query<{ quadra_id: string; id: string; dia_semana: number; inicio: number; fim: number; preco_centavos: number }>(
      `select quadra_id, id, dia_semana, inicio, fim, preco_centavos from horarios_quadra
        where quadra_id = any($1::uuid[]) order by dia_semana, inicio, id`,
      [ids],
    ),
    // Mesmo critério de periodosOcupadosEntre (reservas.ts), para várias quadras.
    db.query<{ quadra_id: string; inicio: Date; fim: Date }>(
      `select quadra_id, inicio, fim from reservas
        where quadra_id = any($1::uuid[])
          and (situacao = 'confirmada' or (situacao = 'segurada' and segura_ate > now()))
          and periodo && tstzrange($2::timestamptz, $3::timestamptz, '[)')
        order by inicio`,
      [ids, new Date(instanteDoMinuto(f.de, 0)), new Date(instanteDoMinuto(f.ate, 1440))],
    ),
  ]);
  const horariosPor = new Map<string, HorarioComId[]>(ids.map((id) => [id, []]));
  for (const h of horarios.rows) {
    horariosPor.get(h.quadra_id)?.push({
      id: h.id, diaSemana: Number(h.dia_semana), inicio: Number(h.inicio), fim: Number(h.fim),
      precoCentavos: Number(h.preco_centavos),
    });
  }
  const ocupadosPor = new Map<string, Periodo[]>(ids.map((id) => [id, []]));
  for (const r of reservas.rows) ocupadosPor.get(r.quadra_id)?.push({ inicio: new Date(r.inicio), fim: new Date(r.fim) });
  return rows.map((r) => ({
    id: r.id,
    nome: r.nome,
    esporte: r.esporte,
    replay: r.replay === true,
    arena: { nome: r.arena, slug: r.slug, local: r.bairro || r.cidade || null },
    horarios: horariosPor.get(r.id) ?? [],
    ocupados: ocupadosPor.get(r.id) ?? [],
  }));
}
