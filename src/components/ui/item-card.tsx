import { BADGE_CLASS, bordaElemento, estiloBadgeTipo, corElemento } from "@/utils/badge-utils";
import { capitalizeFirst, parsePaginaParaLeitor, type Categoria } from "@/lib/categorias";
import ExpandableText, { ExpandableTextToggle } from "./expandable-text";
import MarkdownRenderer from "./markdown-renderer";
import { ChevronDown, ChevronRight } from "lucide-react";
import { memo, useCallback, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Source from "./source";
import ItemActionsBar from "./item-actions-bar";
import { ItemNoteBox } from "./item-note";
import RollChip from "./roll-chip";
import { AutoLinkProvider } from "@/context/auto-link-context";
import { useUI } from "@/context/ui-context";
import { ehExpressaoDadoValida } from "@/lib/dice";
import PaperDiv from "./paper-div";
import { useData } from "@/context/data-context";
import { useReferencePopover } from "@/stores/use-reference-popover";
import type { Ameaca, Equipamento, Origem, Poder, Regra, Ritual, Trilha } from "@/lib/schemas";

const REGEX_ESCAPAR = /[.*+?^${}()|[\]\\]/g;

function formatarDescricao(nome: string, descricao: string): string {
    if (!descricao) return "";
    const nome_escapado = nome.replace(REGEX_ESCAPAR, "\\$&");
    const regex = new RegExp(`^${nome_escapado}[\\.\\-\\:\\s]*`, "i");
    const texto_limpo = descricao.replace(regex, "").trim();
    return capitalizeFirst(texto_limpo);
}

const LinhaStatus = ({
    label,
    valor,
    rolavelOrigem,
}: {
    label: string;
    valor: string | number | null | undefined;
    rolavelOrigem?: string;
}) => {
    const { preferencias } = useUI();
    if (valor === null || valor === undefined || valor === "") return null;
    const texto = String(valor);
    const pode_rolar = Boolean(
        rolavelOrigem && preferencias.clickToRoll && ehExpressaoDadoValida(texto)
    );
    return (
        <div className="flex flex-wrap justify-between items-baseline border-b border-dashed border-gray-400/80 py-1 gap-x-2 gap-y-0.5">
            <span className="font-special text-xs text-gray-600 uppercase tracking-wide shrink-0">{label}:</span>
            {pode_rolar ? (
                <RollChip
                    formula={texto}
                    label={label}
                    origem={rolavelOrigem}
                    className="font-bold text-gray-900 text-sm text-right"
                />
            ) : (
                <span className="font-bold text-gray-900 text-sm text-right wrap-break-word">{capitalizeFirst(texto)}</span>
            )}
        </div>
    );
};

function SecaoExpansivel({
    etiqueta,
    tituloDireita,
    conteudo,
    preservarQuebras = false,
    forceExpand = false,
}: {
    etiqueta: ReactNode;
    tituloDireita?: string;
    conteudo: string;
    preservarQuebras?: boolean;
    forceExpand?: boolean;
}) {
    const [is_open, setIsOpen] = useState(false);
    const aberto = forceExpand || is_open;

    return (
        <div className="mb-2 last:mb-0 transition-all">
            <button
                type="button"
                aria-expanded={aberto}
                onClick={() => setIsOpen((atual) => !atual)}
                className="cursor-pointer w-full flex items-center justify-between hover:bg-gray-200/50 text-left"
            >
                <div className="flex items-center gap-2 h-7 bg-black w-fit shrink-0">
                    <span className="font-special text-sm tracking-wider uppercase text-white px-3 shrink-0">
                        {etiqueta}
                    </span>
                </div>
                <div className={`w-full flex ${tituloDireita ? "justify-between px-3" : "justify-end"} bg-gray-200 h-7 border border-l-0 border-dashed border-gray-400 items-center`}>
                    {tituloDireita && (
                        <span className="font-semibold font-blur text-base text-gray-900 leading-tight">{tituloDireita}</span>
                    )}
                    <ChevronDown className={`size-4 ${tituloDireita ? "ml-2" : "mr-3"} text-black transition-transform duration-200 print:hidden ${aberto ? "rotate-180" : ""}`} />
                </div>
            </button>
            <div className={`p-3 border border-t-0 border-dashed border-gray-400 bg-gray-200 text-sm text-justify text-gray-800 leading-relaxed ${preservarQuebras ? "whitespace-pre-wrap" : ""} ${aberto ? "" : "hidden print:block"}`}>
                <MarkdownRenderer content={conteudo} isCompact />
            </div>
        </div>
    );
}

function AprimoramentoDropdown({
    aprimoramento,
    forceExpand = false,
}: {
    aprimoramento: { nome: string; custo: string; descricao: string };
    forceExpand?: boolean;
}) {
    if (!aprimoramento) return null;
    return (
        <SecaoExpansivel
            etiqueta={
                <>
                    {aprimoramento.nome}{" "}
                    <span className="font-sans font-bold opacity-80 tracking-normal ml-0.5">({aprimoramento.custo})</span>
                </>
            }
            conteudo={capitalizeFirst(aprimoramento.descricao)}
            forceExpand={forceExpand}
        />
    );
}

function NexDropdown({
    label,
    text,
    forceExpand = false,
}: {
    label: string;
    text?: string | null;
    forceExpand?: boolean;
}) {
    if (!text) return null;
    const index_ponto = text.indexOf(".");
    const titulo = index_ponto !== -1 ? text.substring(0, index_ponto) : "Habilidade";
    const descricao = index_ponto !== -1 ? text.substring(index_ponto + 1).trim() : text;
    return (
        <SecaoExpansivel
            etiqueta={label}
            tituloDireita={titulo}
            conteudo={descricao}
            preservarQuebras
            forceExpand={forceExpand}
        />
    );
}

function RegraExpandivel({ content, expandAll = false }: { content: string; expandAll?: boolean }) {
    const [expandido, setExpandido] = useState(false);
    if (expandAll) {
        return <MarkdownRenderer content={content} isCompact={true} />;
    }
    return (
        <div className="relative">
            <div className={`transition-all duration-300 ${expandido ? "max-h-none" : "max-h-40 overflow-hidden print:max-h-none print:overflow-visible"}`}>
                <MarkdownRenderer content={content} isCompact={true} />
            </div>
            <ExpandableTextToggle
                expanded={expandido}
                onClick={() => setExpandido(!expandido)}
            />
        </div>
    );
}

function AmeacaCardBody({ item }: { item: Ameaca }) {
    const navigate = useNavigate();
    const machucado_valor = item.machucado ?? Math.floor((item.pv ?? 0) / 2);
    const caracteristicas = (item.blocos ?? []).filter(
        (b) => b.secao === "caracteristicas" || b.secao === "tracos"
    );
    const acoes = (item.blocos ?? []).filter((b) => b.secao === "acoes");
    const tem_enigma = (item.blocos ?? []).some((b) => b.secao === "enigma");

    return (
        <div className="space-y-3">
            <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="bg-gray-900 text-white font-special text-sm uppercase px-2.5 py-0.5 font-bold">
                        VD {item.vd}
                    </span>
                    <span className={`${BADGE_CLASS} ${estiloBadgeTipo("default")} text-xs py-0.5`}>
                        {item.tipo} • {item.tamanho}
                    </span>
                    {(item.elementos ?? []).map((e: string) => (
                        <span key={`p-${e}`} className={`${BADGE_CLASS} ${corElemento(e)} text-xs py-0.5`}>
                            {e}
                        </span>
                    ))}
                    {(item.grupos ?? []).map((g: string) => (
                        <span key={`g-${g}`} className={`${BADGE_CLASS} ${estiloBadgeTipo("default")} text-xs py-0.5`}>
                            {g}
                        </span>
                    ))}
                    {tem_enigma && (
                        <span className="text-[11px] font-special uppercase px-2 py-0.5 border border-dashed border-gray-900 bg-gray-900/10 text-gray-900 font-bold">
                            ◆ Enigma
                        </span>
                    )}
                </div>
                {(item.elementosSecundarios ?? []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                        {(item.elementosSecundarios ?? []).map((e: string) => (
                            <span
                                key={`s-${e}`}
                                title="Elemento secundário"
                                className={`${BADGE_CLASS} ${corElemento(e)} text-[10px] px-1.5 py-0`}
                            >
                                {e}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {item.atributos && (
                <div className="grid grid-cols-5 gap-1.5 text-center">
                    {(
                        [
                            ["AGI", item.atributos.agi],
                            ["FOR", item.atributos.for],
                            ["INT", item.atributos.int],
                            ["PRE", item.atributos.pre],
                            ["VIG", item.atributos.vig],
                        ] as const
                    ).map(([sigla, valor]) => (
                        <div key={sigla} className="flex flex-col">
                            <span className="bg-gray-900 text-white font-special text-[10px] uppercase tracking-wider py-0.5">
                                {sigla}
                            </span>
                            <span className="font-special text-base font-bold text-gray-900 py-0.5 bg-white/70 border border-t-0 border-dashed border-gray-400">
                                {valor ?? "—"}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-gray-100/90 border border-gray-400/50 p-3 space-y-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                    <LinhaStatus label="PV" valor={`${item.pv} (Mach. ${machucado_valor})`} />
                    <LinhaStatus label="Defesa" valor={item.defesa?.valor} />
                    <LinhaStatus
                        label="Resistências"
                        valor={
                            item.defesa
                                ? `F ${item.defesa.fortitude} • R ${item.defesa.reflexos} • V ${item.defesa.vontade}`
                                : null
                        }
                    />
                    <LinhaStatus label="Desloc." valor={item.deslocamento} />
                    <LinhaStatus
                        label="Sentidos"
                        valor={
                            item.sentidos
                                ? `Perc. ${item.sentidos.percepcao} • Inic. ${item.sentidos.iniciativa}`
                                : null
                        }
                    />
                    {item.vulnerabilidades?.length > 0 && (
                        <LinhaStatus label="Vulnerável" valor={item.vulnerabilidades.join(", ")} />
                    )}
                </div>
                {item.resistencias?.length > 0 && (
                    <LinhaStatus label="RD / Resist." valor={item.resistencias.join(", ")} />
                )}
            </div>

            {(caracteristicas.length > 0 || acoes.length > 0) && (
                <div className="bg-gray-200/60 border border-dashed border-gray-400 px-3 py-2 space-y-1.5 text-xs">
                    {caracteristicas.length > 0 && (
                        <div>
                            <span className="font-special uppercase text-gray-700 font-bold mr-1.5">
                                Características:
                            </span>
                            <span className="text-gray-900 font-medium">
                                {caracteristicas.map((c) => c.titulo).join(" • ")}
                            </span>
                        </div>
                    )}
                    {acoes.length > 0 && (
                        <div>
                            <span className="font-special uppercase text-gray-700 font-bold mr-1.5">
                                Ações:
                            </span>
                            <span className="text-gray-900 font-medium">
                                {acoes
                                    .map((a) => (a.acao ? `${a.acao} ◆ ${a.titulo}` : a.titulo))
                                    .join(" • ")}
                            </span>
                        </div>
                    )}
                </div>
            )}

            <div className="pt-1 print:hidden">
                <button
                    type="button"
                    onClick={() => {
                        useReferencePopover.getState().fechar();
                        navigate(`/ameacas?id=${encodeURIComponent(item.id)}`);
                    }}
                    className="inline-flex cursor-pointer items-center bg-black/5 gap-0.5 px-1.5 py-0.5 font-special text-[11px] text-black/80 transition-colors hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-800"
                >
                    Ler completo
                    <ChevronRight className="size-2.5" />
                </button>
            </div>
        </div>
    );
}

type CardItem = Record<string, unknown>;

const ItemCard = memo(function ItemCard({
    item,
    categoria,
    showCategory,
    expandAll = false,
    withoutPaper = false,
    isPreview = false,
    hideEscudoPin = false,
}: {
    item: CardItem;
    categoria: Categoria;
    showCategory?: boolean;
    expandAll?: boolean;
    withoutPaper?: boolean;
    isPreview?: boolean;
    hideEscudoPin?: boolean;
}) {
    const { abrirLeitor, abrirEditar } = useUI();
    const { fontesIndex: fontes_index } = useData();
    const [editando_nota, setEditandoNota] = useState(false);

    const id = String(item.id ?? "");
    const nome = String(item.nome ?? "Sem nome");
    const fonte_livro = String(item.fonteLivro ?? item.fonte ?? "");
    const fonte_config = fontes_index.get(fonte_livro);

    const pagina_bruta = (item.fontePagina ?? item.pag) as string | number | undefined | null;
    const pagina_para_leitor = parsePaginaParaLeitor(pagina_bruta);

    const handleToggleNota = useCallback(() => setEditandoNota((atual) => !atual), []);
    const handleIniciarNota = useCallback(() => setEditandoNota(true), []);
    const handleFecharNota = useCallback(() => setEditandoNota(false), []);
    const handleEditar = useCallback(() => abrirEditar(categoria, item), [abrirEditar, categoria, item]);
    const handleAbrirLeitor = useCallback(
        () => abrirLeitor(fonte_config?.id ?? fonte_livro, pagina_para_leitor),
        [abrirLeitor, fonte_config?.id, fonte_livro, pagina_para_leitor]
    );

    const card_content = (
        <div className="flex flex-col min-h-full w-full min-w-0">
            <div className="grow min-w-0">
                <div className="flex justify-between items-start mb-4 gap-2">
                    <h3 className="text-2xl font-special underline wrap-break-word text-gray-950 dark:text-zinc-100">
                        {nome}
                    </h3>
                    {showCategory && (
                        <span className="text-xs uppercase font-daisy bg-black text-white px-2 py-1 shrink-0">
                            {categoria}
                        </span>
                    )}
                </div>

                <AutoLinkProvider excludeId={id} origemNome={nome}>
                    <CardBody item={item} categoria={categoria} expandAll={expandAll} />
                </AutoLinkProvider>

                {!isPreview && (
                    <ItemNoteBox
                        categoria={categoria}
                        itemId={id}
                        editando={editando_nota}
                        onIniciarEdicao={handleIniciarNota}
                        onFecharEdicao={handleFecharNota}
                    />
                )}
            </div>

            <div className="flex items-center justify-between pt-3 mt-4 border-t border-dashed border-gray-400 dark:border-zinc-700 shrink-0">
                <Source
                    fonte={fonte_livro}
                    pagina={pagina_bruta ?? ""}
                    onOpenReader={handleAbrirLeitor}
                />
                {!isPreview && (
                    <div className="print:hidden">
                        <ItemActionsBar
                            categoria={categoria}
                            itemId={id}
                            nome={nome}
                            item={item}
                            onToggleNota={handleToggleNota}
                            onEditar={handleEditar}
                            hideEscudoPin={hideEscudoPin}
                        />
                    </div>
                )}
            </div>
        </div>
    );

    if (withoutPaper) {
        return <div className="relative w-full">{card_content}</div>;
    }

    return (
        <div className="relative group flex h-full">
            <PaperDiv className="flex flex-col h-full w-full">
                {card_content}
            </PaperDiv>
        </div>
    );
});

export default ItemCard;

export function CardBody({
    item: raw_item,
    categoria,
    expandAll = false,
}: {
    item: CardItem;
    categoria: string;
    expandAll?: boolean;
}) {
    switch (categoria) {
        case "poderes": {
            const item = raw_item as unknown as Poder;
            return (
                <>
                    <div className="flex flex-row flex-wrap gap-2 mb-4">
                        <span className={`${BADGE_CLASS} ${estiloBadgeTipo(item.tipo)}`}>{item.tipo}</span>
                        {item.elemento && <span className={`${BADGE_CLASS} ${corElemento(item.elemento)}`}>{item.elemento}</span>}
                    </div>
                    <div className="mb-4 text-sm text-gray-800 leading-relaxed">
                        <ExpandableText text={item.descricao} limit={item.afinidade ? 180 : item.preRequisitos ? 240 : 320} forceExpand={expandAll} />
                    </div>

                    {item.preRequisitos && (
                        <div className="flex mb-4 flex-row min-h-7">
                            <div className="flex items-center px-3 py-1 text-white font-special font-normal text-sm bg-gray-900 ">
                                Pré-requisitos:
                            </div>
                            <div className="flex items-center px-3 py-1 grow bg-gray-200 border border-l-0 border-dashed border-gray-400">
                                <span className="text-sm font-medium text-gray-800">{item.preRequisitos}</span>
                            </div>
                        </div>
                    )}

                    {item.afinidade && (
                        <div className={`mb-3 px-3 py-2 border-l-4 ${bordaElemento(item.elemento)} bg-gray-300/30`}>
                            <span className="font-special text-base tracking-wider block uppercase text-gray-900 mb-1">Afinidade:</span>
                            <div className="text-sm text-gray-800 leading-relaxed">
                                <ExpandableText text={item.afinidade} limit={160} forceExpand={expandAll} />
                            </div>
                        </div>
                    )}
                </>
            );
        }

        case "rituais": {
            const item = raw_item as unknown as Ritual;
            const status_rituais = [
                { label: "Execução", valor: item.execucao }, { label: "Alcance", valor: item.alcance },
                { label: "Alvo", valor: item.alvo }, { label: "Área", valor: item.area },
                { label: "Duração", valor: item.duracao }, { label: "Resistência", valor: item.resistencia }
            ].filter(s => s.valor !== null && s.valor !== undefined && s.valor !== "");
            return (
                <>
                    <div className="flex flex-wrap gap-2 mb-4">
                        {item.elemento.map((e: string) => (
                            <span key={e} className={`${BADGE_CLASS} ${corElemento(e)}`}>{e} {item.circulo}</span>
                        ))}
                    </div>

                    {status_rituais.length > 0 && (
                        <div className={`mb-4 bg-gray-100/90 border border-gray-400/50 p-3 grid gap-x-6 gap-y-1.5 ${status_rituais.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                            {status_rituais.map((status, index) => <LinhaStatus key={index} label={status.label} valor={status.valor} />)}
                        </div>
                    )}

                    <div className="mb-4 text-sm text-gray-800 leading-relaxed">
                        <ExpandableText text={item.descricao} limit={item.aprimoramentos?.length ? 180 : 300} forceExpand={expandAll} />
                    </div>

                    {item.aprimoramentos && item.aprimoramentos.length > 0 && (
                        <div className="mt-2">
                            {item.aprimoramentos.map((ap, index) => (
                                <AprimoramentoDropdown key={index} aprimoramento={ap} forceExpand={expandAll} />
                            ))}
                        </div>
                    )}
                </>
            );
        }

        case "origens": {
            const item = raw_item as unknown as Origem;
            return (
                <>
                    <div className="text-sm text-gray-800 leading-relaxed mb-4">
                        <ExpandableText text={item.descricao} limit={180} forceExpand={expandAll} />
                    </div>

                    <div className="flex mb-4 flex-row min-h-7">
                        <div className="flex items-center px-3 py-1 text-white font-special font-normal text-sm bg-gray-900">
                            Perícias Treinadas:
                        </div>
                        <div className="flex items-center px-3 py-1 grow bg-gray-200 border border-l-0 border-dashed border-gray-400">
                            <span className="text-sm font-medium text-gray-800">{item.pericias}</span>
                        </div>
                    </div>

                    <div className="mb-3 bg-gray-200 border border-gray-400/50 px-3 py-2">
                        <span className="font-special text-base tracking-wider block uppercase text-gray-900 mb-1">{item.tecnicaNome}:</span>
                        <div className="text-sm text-gray-800 leading-relaxed">
                            <ExpandableText text={item.tecnicaDescricao} limit={220} forceExpand={expandAll} />
                        </div>
                    </div>
                </>
            );
        }

        case "trilhas": {
            const item = raw_item as unknown as Trilha;
            return (
                <>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <span className={`${BADGE_CLASS} ${estiloBadgeTipo(item.tipo)}`}>{item.tipo}</span>
                    </div>

                    <div className="mb-4 text-sm text-gray-800 leading-relaxed">
                        <ExpandableText text={item.descricao ?? ""} limit={item.especial ? 180 : 260} forceExpand={expandAll} />
                    </div>

                    {item.especial && (
                        <div className="mb-4 bg-gray-400/20 border border-gray-400/50 px-3 py-2">
                            <p className="text-xs text-gray-800"><span className="font-special text-xs tracking-wider mr-1 uppercase text-gray-900">Especial:</span><span className="font-medium text-sm">{item.especial}</span></p>
                        </div>
                    )}

                    <div className="mt-2">
                        <NexDropdown label={item.tipo === "Sobrevivente" ? "Estágio 2" : "NEX 10%"} text={item.nex10} forceExpand={expandAll} />
                        <NexDropdown label={item.tipo === "Sobrevivente" ? "Estágio 4" : "NEX 40%"} text={item.nex40} forceExpand={expandAll} />
                        {item.tipo !== "Sobrevivente" && (
                            <>
                                <NexDropdown label="NEX 65%" text={item.nex65} forceExpand={expandAll} />
                                <NexDropdown label="NEX 99%" text={item.nex99} forceExpand={expandAll} />
                            </>
                        )}
                    </div>
                </>
            );
        }

        case "regras": {
            const item = raw_item as unknown as Regra;
            return (
                <>
                    <div className="flex gap-2 mb-4 flex-wrap">
                        {item.categoria.map((cat: string) => (
                            <span key={cat} className={`${BADGE_CLASS} ${estiloBadgeTipo('default')}`}>{cat}</span>
                        ))}
                    </div>
                    <div className="text-sm text-gray-800 leading-relaxed">
                        <RegraExpandivel content={item.descricao} expandAll={expandAll} />
                    </div>
                </>
            );
        }

        case "ameacas":
            return <AmeacaCardBody item={raw_item as unknown as Ameaca} />;

        case "equipamentos": {
            const item = raw_item as unknown as Equipamento;
            const tipos = Array.isArray(item.tipo) ? item.tipo : [item.tipo];
            const is_arma = tipos.includes("Arma");
            const is_amaldicoado = tipos.includes("Item Amaldiçoado");
            const hide_subtipo = is_amaldicoado && !is_arma;

            const show_cat_esp = !tipos.includes('Modificação') && !tipos.includes('Maldição');

            const status_equip = [
                { label: "Proficiência", valor: item.arma?.armaTipo },
                { label: "Empunhadura", valor: item.arma?.empunhadura },
                { label: "Categoria", valor: item.arma?.catArma },
                { label: "Munição", valor: item.arma?.municao },
                { label: "Dano", valor: item.dano },
                { label: "Crítico", valor: item.critico },
                { label: "Alcance", valor: item.alcance },
                { label: "Tipo Dano", valor: item.tipoDano },
            ].filter(s => s.valor !== null && s.valor !== undefined && s.valor !== "");

            return (
                <>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <div className="w-full flex gap-2">
                            {show_cat_esp && item.categoria && (
                                <div className="flex items-center justify-center overflow-hidden h-5">
                                    <span className="bg-gray-900 text-white font-special text-xs px-2 h-full flex items-center uppercase">Cat</span>
                                    <span className="font-bold text-gray-900 bg-white/70 border border-l-0 border-dashed border-gray-600 px-2 h-full text-sm flex items-center">{item.categoria}</span>
                                </div>
                            )}

                            {show_cat_esp && item.espaco !== undefined && item.espaco !== null && (
                                <div className="flex items-center justify-center overflow-hidden h-5">
                                    <span className="bg-gray-900 text-white font-special text-xs px-2 h-full flex items-center uppercase">Esp</span>
                                    <span className="font-bold text-gray-900 bg-white/70 border border-l-0 border-dashed border-gray-600 px-2 h-full text-sm flex items-center">{item.espaco}</span>
                                </div>
                            )}
                        </div>

                        {tipos.map((t: string) => (
                            <span key={t} className={`${BADGE_CLASS} ${estiloBadgeTipo(t)}`}>{t}</span>
                        ))}

                        {item.subtipo && !hide_subtipo && (
                            <span className={`${BADGE_CLASS} border-dashed border-gray-400 bg-gray-200/50 text-gray-700`}>
                                {item.subtipo}
                            </span>
                        )}

                        {item.elemento && <span className={`${BADGE_CLASS} ${corElemento(item.elemento)}`}>{item.elemento}</span>}
                    </div>

                    {(is_arma || tipos.includes("Proteção")) && status_equip.length > 0 && (
                        <div className="mb-4 bg-gray-100/90 border border-gray-400/50 p-3 grid gap-x-6 gap-y-1.5 grid-cols-1 sm:grid-cols-2">
                            {status_equip.map((s, i) => (
                                <LinhaStatus
                                    key={i}
                                    label={s.label}
                                    valor={s.valor}
                                    rolavelOrigem={s.label === "Dano" ? item.nome : undefined}
                                />
                            ))}
                        </div>
                    )}

                    <div className="text-sm text-gray-800 leading-relaxed mb-2">
                        <ExpandableText text={formatarDescricao(item.nome, item.descricao || "")} limit={is_arma ? (status_equip.length > 4 ? 160 : 280) : 240} forceExpand={expandAll} />
                    </div>
                </>
            );
        }

        default: {
            const elemento = raw_item.elemento as string | string[] | null | undefined;
            const circulo = raw_item.circulo as string | number | undefined;
            const descricao = String(raw_item.descricao ?? "");
            return (
                <>
                    {elemento && (
                        <div className="flex flex-wrap gap-2 mb-4">
                            {Array.isArray(elemento) ? elemento.map((e: string) => (
                                <span key={e} className={`${BADGE_CLASS} border-gray-800`}>{e} {circulo}</span>
                            )) : (
                                <span className={`${BADGE_CLASS} border-gray-800`}>{elemento}</span>
                            )}
                        </div>
                    )}
                    <div className="text-sm text-gray-800 leading-relaxed mb-2">
                        <ExpandableText text={descricao} limit={240} forceExpand={expandAll} />
                    </div>
                </>
            );
        }
    }
}