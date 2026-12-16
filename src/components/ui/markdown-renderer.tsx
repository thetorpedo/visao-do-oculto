import { Fragment, memo, useMemo, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeRaw from 'rehype-raw';
import { useData } from '@/context/data-context';
import { useUI } from '@/context/ui-context';
import { useAutoLinkContext } from '@/context/auto-link-context';
import {
  encontrarReferencias,
  type IndiceReferencias,
  type ReferenciaItem,
} from '@/lib/reference-index';
import { encontrarExpressoesDado } from '@/lib/dice';
import type { CategoriaTooltip } from '@/lib/preferencias';
import { useReferencePopover } from '@/stores/use-reference-popover';
import RollChip from './roll-chip';

const ReferenceTerm = memo(function ReferenceTerm({
  entradas,
  children,
}: {
  entradas: ReferenciaItem[];
  children: ReactNode;
}) {
  const { preferencias } = useUI();
  const modo_abertura = preferencias.tooltips.modoAbertura;

  const handleMouseEnter = (e: MouseEvent<HTMLSpanElement>) => {
    if (modo_abertura !== 'hover') return;
    useReferencePopover.getState().agendarHover(entradas, e.currentTarget.getBoundingClientRect());
  };

  const handleMouseLeave = () => {
    if (modo_abertura !== 'hover') return;
    useReferencePopover.getState().agendarFechar();
  };

  const handleClick = (e: MouseEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    useReferencePopover.getState().abrirClique(entradas, e.currentTarget.getBoundingClientRect());
  };

  const is_condicao = entradas[0]?.subcategoria === 'condicoes';

  return (
    <span
      role="button"
      tabIndex={0}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          useReferencePopover.getState().abrirClique(entradas, e.currentTarget.getBoundingClientRect());
        }
      }}
      className={`cursor-pointer underline decoration-dotted underline-offset-2 transition-colors rounded-[2px] px-px -mx-px ${
        is_condicao
          ? 'decoration-amber-700/80 hover:bg-amber-300/35 dark:decoration-amber-400/75 dark:hover:bg-amber-500/20'
          : 'decoration-black/50 hover:bg-black/10 dark:decoration-emerald-400/70 dark:hover:bg-emerald-500/20'
      }`}
    >
      {children}
    </span>
  );
});

type RehypePlugins = NonNullable<ComponentProps<typeof ReactMarkdown>['rehypePlugins']>;

const REMARK_PLUGINS = [remarkGfm, remarkBreaks];
const REHYPE_BASE_PLUGINS: RehypePlugins = [rehypeRaw];
const MARKDOWN_OU_HTML_REGEX = /[*_`#[\]>|~<\\\n]|^\s*(?:[-+]|\d+\.)\s|https?:\/\/|www\./m;

const TAGS_IGNORADAS = new Set([
  'a',
  'code',
  'pre',
  'mark',
  'button',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

const TAGS_ENFASE = new Set(['em', 'i', 'strong', 'b']);

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

type SegmentoInterativo =
  | { tipo: 'ref'; inicio: number; fim: number; texto: string; entradas: ReferenciaItem[] }
  | { tipo: 'roll'; inicio: number; fim: number; formula: string };

function coletarSegmentosInterativos(
  texto: string,
  opcoes: {
    tooltipsAtivos: boolean;
    clickToRollAtivo: boolean;
    indice: IndiceReferencias;
    categoriasAtivas: Record<CategoriaTooltip, boolean>;
    excludeId?: string;
    dentroDeEnfase: boolean;
  }
): SegmentoInterativo[] {
  const candidatos: SegmentoInterativo[] = [];

  if (opcoes.clickToRollAtivo) {
    for (const m of encontrarExpressoesDado(texto)) {
      candidatos.push({
        tipo: 'roll',
        inicio: m.inicio,
        fim: m.fim,
        formula: m.formula,
      });
    }
  }

  if (opcoes.tooltipsAtivos) {
    for (const m of encontrarReferencias(texto, opcoes.indice, {
      categoriasAtivas: opcoes.categoriasAtivas,
      excludeId: opcoes.excludeId,
      dentroDeEnfase: opcoes.dentroDeEnfase,
    })) {
      candidatos.push({
        tipo: 'ref',
        inicio: m.inicio,
        fim: m.fim,
        texto: m.textoOriginal,
        entradas: m.entradas,
      });
    }
  }

  if (candidatos.length === 0) return [];

  // Ordena por início; em empate prioriza roll, depois maior comprimento
  candidatos.sort((a, b) => {
    if (a.inicio !== b.inicio) return a.inicio - b.inicio;
    if (a.tipo !== b.tipo) return a.tipo === 'roll' ? -1 : 1;
    return b.fim - b.inicio - (a.fim - a.inicio);
  });

  const filtrados: SegmentoInterativo[] = [];
  let ultimo_fim = 0;
  for (const c of candidatos) {
    if (c.inicio < ultimo_fim) continue;
    filtrados.push(c);
    ultimo_fim = c.fim;
  }

  return filtrados;
}

function renderTextoSimplesInterativo(
  texto: string,
  opcoes: {
    tooltipsAtivos: boolean;
    clickToRollAtivo: boolean;
    indice: IndiceReferencias;
    categoriasAtivas: Record<CategoriaTooltip, boolean>;
    excludeId?: string;
    origemNome?: string;
  }
): ReactNode {
  const segmentos = coletarSegmentosInterativos(texto, {
    ...opcoes,
    dentroDeEnfase: false,
  });

  if (segmentos.length === 0) return texto;

  const partes: ReactNode[] = [];
  let cursor = 0;

  for (let i = 0; i < segmentos.length; i++) {
    const seg = segmentos[i];
    if (seg.inicio > cursor) {
      partes.push(<Fragment key={`t-${i}`}>{texto.slice(cursor, seg.inicio)}</Fragment>);
    }
    if (seg.tipo === 'ref') {
      partes.push(
        <ReferenceTerm key={`r-${i}-${seg.inicio}`} entradas={seg.entradas}>
          {seg.texto}
        </ReferenceTerm>
      );
    } else {
      partes.push(
        <RollChip
          key={`d-${i}-${seg.inicio}`}
          formula={seg.formula}
          origem={opcoes.origemNome}
        />
      );
    }
    cursor = seg.fim;
  }

  if (cursor < texto.length) {
    partes.push(<Fragment key="t-end">{texto.slice(cursor)}</Fragment>);
  }

  return partes;
}

function criarRehypeInterativo(
  opcoes: {
    tooltipsAtivos: boolean;
    clickToRollAtivo: boolean;
    indice: IndiceReferencias;
    categoriasAtivas: Record<CategoriaTooltip, boolean>;
    excludeId?: string;
  },
  matchesRefPorIdx: ReferenciaItem[][],
  formulasRollPorIdx: string[]
) {
  return function rehypeInterativo() {
    return (tree: HastNode) => {
      matchesRefPorIdx.length = 0;
      formulasRollPorIdx.length = 0;

      const visitar = (node: HastNode, dentroDeEnfase: boolean) => {
        if (!node.children || node.children.length === 0) return;

        const novos_filhos: HastNode[] = [];

        for (const filho of node.children) {
          if (filho.type === 'text' && typeof filho.value === 'string' && filho.value.length >= 2) {
            const segmentos = coletarSegmentosInterativos(filho.value, {
              ...opcoes,
              dentroDeEnfase,
            });

            if (segmentos.length === 0) {
              novos_filhos.push(filho);
              continue;
            }

            let cursor = 0;
            for (const seg of segmentos) {
              if (seg.inicio > cursor) {
                novos_filhos.push({ type: 'text', value: filho.value.slice(cursor, seg.inicio) });
              }
              if (seg.tipo === 'ref') {
                const idx = matchesRefPorIdx.length;
                matchesRefPorIdx.push(seg.entradas);
                novos_filhos.push({
                  type: 'element',
                  tagName: 'span',
                  properties: { dataVdoRef: String(idx) },
                  children: [{ type: 'text', value: seg.texto }],
                });
              } else {
                const idx = formulasRollPorIdx.length;
                formulasRollPorIdx.push(seg.formula);
                novos_filhos.push({
                  type: 'element',
                  tagName: 'span',
                  properties: { dataVdoRoll: String(idx) },
                  children: [{ type: 'text', value: seg.formula }],
                });
              }
              cursor = seg.fim;
            }

            if (cursor < filho.value.length) {
              novos_filhos.push({ type: 'text', value: filho.value.slice(cursor) });
            }
          } else if (filho.type === 'element') {
            const tag = filho.tagName?.toLowerCase() ?? '';
            if (!TAGS_IGNORADAS.has(tag)) {
              visitar(filho, dentroDeEnfase || TAGS_ENFASE.has(tag));
            }
            novos_filhos.push(filho);
          } else {
            novos_filhos.push(filho);
          }
        }

        node.children = novos_filhos;
      };

      visitar(tree, false);
    };
  };
}

const BASE_MARKDOWN_COMPONENTS: Components = {
  table: ({ node: _node, children, className, ...props }) => {
    void _node;
    return (
      <div className="my-3 w-full max-w-full overflow-x-auto scrollbar-thin">
        <table {...props} className={className ? `m-0! ${className}` : 'm-0!'}>
          {children}
        </table>
      </div>
    );
  },
};

const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
  isCompact = false,
  inline = false,
  excludeId: exclude_id_prop,
  disableAutoLinks: disable_prop,
}: {
  content: string;
  isCompact?: boolean;
  inline?: boolean;
  excludeId?: string;
  disableAutoLinks?: boolean;
}) {
  const { indiceReferencias: indice_referencias } = useData();
  const { preferencias } = useUI();
  const auto_link_ctx = useAutoLinkContext();

  const exclude_id = exclude_id_prop ?? auto_link_ctx.excludeId;
  const origem_nome = auto_link_ctx.origemNome;
  const disable_auto_links = disable_prop ?? auto_link_ctx.disableAutoLinks ?? false;
  const tooltips_ativos =
    !disable_auto_links &&
    preferencias.tooltips.habilitado &&
    indice_referencias.totalChaves > 0;
  const click_to_roll_ativo = !disable_auto_links && preferencias.clickToRoll;
  const tem_interatividade = tooltips_ativos || click_to_roll_ativo;
  const categorias_ativas = preferencias.tooltips.categorias;

  const eh_texto_simples = !MARKDOWN_OU_HTML_REGEX.test(content);

  const texto_simples_renderizado = useMemo(() => {
    if (!eh_texto_simples) return null;
    if (!tem_interatividade) return content;
    return renderTextoSimplesInterativo(content, {
      tooltipsAtivos: tooltips_ativos,
      clickToRollAtivo: click_to_roll_ativo,
      indice: indice_referencias,
      categoriasAtivas: categorias_ativas,
      excludeId: exclude_id,
      origemNome: origem_nome,
    });
  }, [
    eh_texto_simples,
    tem_interatividade,
    tooltips_ativos,
    click_to_roll_ativo,
    content,
    indice_referencias,
    categorias_ativas,
    exclude_id,
    origem_nome,
  ]);

  const markdown_config = useMemo(() => {
    if (eh_texto_simples || !tem_interatividade) {
      return { rehypePlugins: REHYPE_BASE_PLUGINS, components: BASE_MARKDOWN_COMPONENTS };
    }

    const matches_ref_por_idx: ReferenciaItem[][] = [];
    const formulas_roll_por_idx: string[] = [];
    const plugin_interativo = criarRehypeInterativo(
      {
        tooltipsAtivos: tooltips_ativos,
        clickToRollAtivo: click_to_roll_ativo,
        indice: indice_referencias,
        categoriasAtivas: categorias_ativas,
        excludeId: exclude_id,
      },
      matches_ref_por_idx,
      formulas_roll_por_idx
    );

    const components: Components = {
      ...BASE_MARKDOWN_COMPONENTS,
      span: ({ node: _node, children, ...props }) => {
        void _node;
        const attrs = props as Record<string, unknown>;
        const ref_idx_str = attrs['data-vdo-ref'];
        if (typeof ref_idx_str === 'string') {
          const entradas = matches_ref_por_idx[Number(ref_idx_str)];
          if (entradas && entradas.length > 0) {
            return <ReferenceTerm entradas={entradas}>{children}</ReferenceTerm>;
          }
        }
        const roll_idx_str = attrs['data-vdo-roll'];
        if (typeof roll_idx_str === 'string') {
          const formula = formulas_roll_por_idx[Number(roll_idx_str)];
          if (formula) {
            return <RollChip formula={formula} origem={origem_nome} />;
          }
        }
        return <span {...props}>{children}</span>;
      },
    };

    return {
      rehypePlugins: [rehypeRaw, plugin_interativo as RehypePlugins[number]] as RehypePlugins,
      components,
    };
  }, [
    eh_texto_simples,
    tem_interatividade,
    tooltips_ativos,
    click_to_roll_ativo,
    indice_referencias,
    categorias_ativas,
    exclude_id,
    origem_nome,
  ]);

  return (
    <div
      className={`${inline ? 'inline prose-p:inline prose-p:my-0 prose-p:mr-1' : 'min-w-0 max-w-full'} text-black dark:text-zinc-200 prose dark:prose-invert max-w-none
      prose-headings:font-blur prose-headings:font-normal prose-headings:border-b prose-headings:text-black dark:prose-headings:text-zinc-100 dark:prose-headings:border-zinc-700
      prose-table:bg-gray-400/30 dark:prose-table:bg-zinc-900/70 prose-table:p-5 prose-table:font-special
      prose-th:border-b-2 prose-th:pb-0 prose-th:font-optima-bold prose-th:text-base dark:prose-th:text-emerald-300 dark:prose-th:border-zinc-700
      prose-tr:even:bg-gray-200/90 dark:prose-tr:even:bg-zinc-800/60
      prose-table:border-separate prose-table:border-spacing-0
      prose-ul:[&>li::marker]:text-red-800 dark:prose-ul:[&>li::marker]:text-emerald-400
      prose-ol:[&>li::marker]:text-red-800 dark:prose-ol:[&>li::marker]:text-emerald-400
      prose-p:text-gray-800 dark:prose-p:text-zinc-300 prose-p:text-justify prose-p:leading-relaxed
      prose-strong:text-gray-900 dark:prose-strong:text-zinc-100 prose-strong:font-bold
      prose-blockquote:border-l-2 prose-blockquote:border-gray-400 prose-blockquote:pl-3 prose-blockquote:italic dark:prose-blockquote:text-zinc-300 dark:prose-blockquote:border-emerald-500/60
      prose-ul:list-disc prose-li:text-gray-800 dark:prose-li:text-zinc-300
      ${
        isCompact
          ? 'prose-sm prose-p:text-sm prose-h1:border-b prose-h1:text-2xl prose-h2:border-b prose-h2:text-xl prose-h2:mt-4'
          : 'prose-sm md:prose-base prose-h1:border-b-2 prose-h2:border-b-2 prose-h2:text-3xl prose-h2:mt-10! prose-h1:text-4xl'
      }`}
    >
      {eh_texto_simples ? (
        <p>{texto_simples_renderizado}</p>
      ) : (
        <ReactMarkdown
          remarkPlugins={REMARK_PLUGINS}
          rehypePlugins={markdown_config.rehypePlugins}
          components={markdown_config.components}
        >
          {content}
        </ReactMarkdown>
      )}
    </div>
  );
});

export default MarkdownRenderer;
