import { useData } from "@/context/data-context";
import { useUI } from "@/context/ui-context";
import { chaveItem, type Categoria } from "@/lib/categorias";
import Fuse from "fuse.js";
import { Clock, Search, ShieldPlus, Trash2, X } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import FolderDiv from "../ui/folder-div";
import PaperDiv from "../ui/paper-div";
import CopyButton from "../ui/copy-button";
import HighlightText from "../ui/highlight-text";
import { Button } from "../ui/button";
import {
  criarIndiceBusca,
  criarRegexSemAcento,
  encontrarIndiceSemAcento,
  filtrarEOrdenarComIndice,
  normalizarTexto,
  removerMarkdown,
  type ItemIndexado,
} from "@/utils/search-utils";

import {
  carregarRecentes,
  obterLinkDiretoItem,
  registrarRecenteGlobal,
  salvarRecentes,
  type ItemRecenteSalvo,
} from "@/lib/recentes";

const MAX_RESULTADOS = 15;

interface ItemGlobal {
  id: string;
  categoria: Categoria;
  nome: string;
  descricaoLimpa: string;
  nomeNorm: string;
  descricaoNorm: string;
  globalType: string;
  link: string;
  rawItem: Record<string, unknown>;
}

const CATEGORIAS_FILTRO: { id: Categoria | "todos"; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "origens", label: "Origens" },
  { id: "poderes", label: "Poderes" },
  { id: "trilhas", label: "Trilhas" },
  { id: "equipamentos", label: "Equipam." },
  { id: "rituais", label: "Rituais" },
  { id: "regras", label: "Regras" },
  { id: "ameacas", label: "Ameaças" },
];

const CACHE_FUSE_NOMES = new WeakMap<ItemGlobal[], Fuse<ItemGlobal>>();
const CACHE_FUSE_COMPLETO = new WeakMap<ItemGlobal[], Fuse<ItemGlobal>>();

function obterFuseNomes(dados: ItemGlobal[]): Fuse<ItemGlobal> {
  const existente = CACHE_FUSE_NOMES.get(dados);
  if (existente) return existente;
  const instance = new Fuse(dados, {
    keys: ["nomeNorm"],
    threshold: 0.35,
    distance: 40,
    ignoreLocation: true,
  });
  CACHE_FUSE_NOMES.set(dados, instance);
  return instance;
}

function obterFuseCompleto(dados: ItemGlobal[]): Fuse<ItemGlobal> {
  const existente = CACHE_FUSE_COMPLETO.get(dados);
  if (existente) return existente;
  const instance = new Fuse(dados, {
    keys: [
      { name: "nomeNorm", weight: 3.0 },
      { name: "descricaoNorm", weight: 1.0 },
    ],
    threshold: 0.35,
    distance: 40,
    ignoreLocation: true,
  });
  CACHE_FUSE_COMPLETO.set(dados, instance);
  return instance;
}

const MARK_SEARCH_CLASS = "bg-yellow-300 text-gray-900 underline px-0.5";

interface GlobalSearchModalProps {
  dadosGlobais: ItemGlobal[];
  dadosPorChave: Map<string, ItemGlobal>;
  indiceGlobal: ReadonlyMap<ItemGlobal, ItemIndexado<ItemGlobal>>;
  onClose: () => void;
}

function GlobalSearchModal({
  dadosGlobais,
  dadosPorChave,
  indiceGlobal,
  onClose,
}: GlobalSearchModalProps) {
  const { abrirPinEscudo } = useUI();
  const navigate = useNavigate();

  const [busca, setBusca] = useState("");
  const [categoria_filtro, setCategoriaFiltro] = useState<Categoria | "todos">("todos");
  const busca_diferida = useDeferredValue(busca);
  const [indice_selecionado, setIndiceSelecionado] = useState(0);
  const [recentes, setRecentes] = useState<ItemRecenteSalvo[]>(carregarRecentes);
  const input_ref = useRef<HTMLInputElement>(null);
  const item_refs = useRef<(HTMLAnchorElement | null)[]>([]);

  const dados_filtrados_por_categoria = useMemo(() => {
    if (categoria_filtro === "todos") return dadosGlobais;
    return dadosGlobais.filter((d) => d.categoria === categoria_filtro);
  }, [dadosGlobais, categoria_filtro]);

  const resultados = useMemo(() => {
    const termo_bruto = busca_diferida.trim();
    if (termo_bruto.length < 2) {
      return [];
    }

    const base = dados_filtrados_por_categoria;
    const exatos = filtrarEOrdenarComIndice(base, termo_bruto, indiceGlobal);
    if (exatos.length >= MAX_RESULTADOS) {
      return exatos.slice(0, MAX_RESULTADOS);
    }

    const vistos = new Set<ItemGlobal>(exatos);
    const combinados: ItemGlobal[] = [...exatos];
    const termo_norm = normalizarTexto(termo_bruto);

    for (const res of obterFuseNomes(base).search(termo_norm, { limit: MAX_RESULTADOS })) {
      if (!vistos.has(res.item)) {
        vistos.add(res.item);
        combinados.push(res.item);
        if (combinados.length >= MAX_RESULTADOS) return combinados;
      }
    }

    if (termo_norm.length >= 3 && combinados.length < MAX_RESULTADOS) {
      for (const res of obterFuseCompleto(base).search(termo_norm, { limit: MAX_RESULTADOS * 2 })) {
        if (!vistos.has(res.item)) {
          vistos.add(res.item);
          combinados.push(res.item);
          if (combinados.length >= MAX_RESULTADOS) return combinados;
        }
      }
    }

    return combinados;
  }, [busca_diferida, dados_filtrados_por_categoria, indiceGlobal]);

  const recentes_resolvidos = useMemo<ItemGlobal[]>(() => {
    const lista: ItemGlobal[] = [];
    for (const r of recentes) {
      if (categoria_filtro !== "todos" && r.categoria !== categoria_filtro) continue;
      const item = dadosPorChave.get(`${r.categoria}:${r.id}`);
      if (item) lista.push(item);
    }
    return lista;
  }, [recentes, categoria_filtro, dadosPorChave]);

  const mostrando_recentes = busca.trim().length < 2;
  const lista_ativa = mostrando_recentes ? recentes_resolvidos : resultados;

  useEffect(() => {
    const timer = setTimeout(() => input_ref.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    item_refs.current[indice_selecionado]?.scrollIntoView({ block: "nearest" });
  }, [indice_selecionado]);

  const registrarRecente = (item: ItemGlobal) => {
    const proximos = registrarRecenteGlobal({
      id: item.id,
      categoria: item.categoria,
      nome: item.nome,
      globalType: item.globalType,
      link: item.link,
    });
    setRecentes(proximos);
  };

  const limparRecentes = () => {
    setRecentes([]);
    salvarRecentes([]);
  };

  const abrirResultado = (item: ItemGlobal) => {
    registrarRecente(item);
    onClose();
    navigate(item.link);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (lista_ativa.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev + 1) % lista_ativa.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndiceSelecionado((prev) => (prev - 1 + lista_ativa.length) % lista_ativa.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item_ativo = lista_ativa[indice_selecionado] ?? lista_ativa[0];
      if (item_ativo) abrirResultado(item_ativo);
    }
  };

  const renderSnippet = (texto_limpo: string) => {
    const termo_bruto = busca_diferida.trim();
    if (termo_bruto.length < 2) {
      return texto_limpo.length > 160 ? `${texto_limpo.slice(0, 160)}...` : texto_limpo;
    }

    let termo_alvo = termo_bruto;
    let start = encontrarIndiceSemAcento(texto_limpo, termo_alvo);

    if (start === -1 && termo_bruto.length > 3) {
      termo_alvo = termo_bruto.slice(0, Math.max(3, termo_bruto.length - 2));
      start = encontrarIndiceSemAcento(texto_limpo, termo_alvo);
    }
    if (start === -1) {
      return texto_limpo.length > 180 ? `${texto_limpo.slice(0, 180)}...` : texto_limpo;
    }

    const end = start + termo_alvo.length;
    const margem = 110;
    const ponto_inicial = Math.max(0, start - margem);
    const ponto_final = Math.min(texto_limpo.length, end + margem + 20);

    const snippet = texto_limpo.slice(ponto_inicial, ponto_final);
    const regex_sub = termo_alvo === termo_bruto ? regex_exato : criarRegexSemAcento(termo_alvo, "gi");

    return (
      <>
        {ponto_inicial > 0 ? "..." : ""}
        <HighlightText text={snippet} regex={regex_sub} markClassName={MARK_SEARCH_CLASS} />
        {ponto_final < texto_limpo.length ? "..." : ""}
      </>
    );
  };

  const termo_raw = busca_diferida.trim();
  const { regex_exato, regex_truncado } = useMemo(() => {
    if (termo_raw.length < 2) return { regex_exato: null, regex_truncado: null };
    return {
      regex_exato: criarRegexSemAcento(termo_raw, "gi"),
      regex_truncado: termo_raw.length > 4 ? criarRegexSemAcento(termo_raw.slice(0, -1), "gi") : null,
    };
  }, [termo_raw]);

  return (
    <div className="fixed inset-0 z-70 flex items-start justify-center px-4 bg-black/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <FolderDiv className="relative w-full my-auto max-w-2xl flex flex-col max-h-[80vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center px-4 py-2 border-2 border-dashed border-black/40 bg-black/5 text-black/90 shrink-0">
          <Search className="size-4 opacity-90 mr-2.5 shrink-0" />
          <input
            ref={input_ref}
            type="text"
            placeholder="Pesquisar origens, poderes, rituais, regras, ameaças..."
            className="grow h-6 bg-transparent outline-none font-special text-sm placeholder:text-black/40 text-black/90"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setIndiceSelecionado(0);
            }}
            onKeyDown={handleInputKeyDown}
          />
          {busca && (
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setIndiceSelecionado(0);
                input_ref.current?.focus();
              }}
              className="text-black/90 p-1 cursor-pointer"
              aria-label="Limpar busca"
              title="Limpar busca"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1 border-b border-black/15 pb-2 dark:border-zinc-800 shrink-0">
          {CATEGORIAS_FILTRO.map((cat) => {
            const ativo = categoria_filtro === cat.id;
            return (
              <Button
                key={cat.id}
                type="button"
                variant={ativo ? "default" : "outline"}
                size="xs"
                onClick={() => {
                  setCategoriaFiltro(cat.id);
                  setIndiceSelecionado(0);
                  input_ref.current?.focus();
                }}
                className="uppercase text-[11px] h-6 px-2"
              >
                {cat.label}
              </Button>
            );
          })}
        </div>

        <div className="min-h-0 flex-auto overflow-y-auto p-1">
          {mostrando_recentes && (
            <div className="flex items-center justify-between px-1.5 pt-2 pb-1">
              <span className="flex items-center gap-1.5 font-special text-[11px] uppercase tracking-wider text-black/60 dark:text-zinc-400">
                <Clock className="size-3" />
                Acessados recentemente
              </span>
              {recentes.length > 0 && (
                <button
                  type="button"
                  onClick={limparRecentes}
                  className="flex items-center gap-1 font-special text-[10px] uppercase text-black/50 hover:text-red-700 dark:text-zinc-500 dark:hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="size-3" />
                  Limpar
                </button>
              )}
            </div>
          )}

          {mostrando_recentes && recentes_resolvidos.length === 0 ? (
            <div className="p-8 text-center text-black/60 font-special text-sm">
              Digite pelo menos 2 caracteres para buscar.
            </div>
          ) : !mostrando_recentes && resultados.length === 0 ? (
            <div className="p-8 text-center text-black/60 font-special text-sm">
              Nenhum registro encontrado para "{busca}".
            </div>
          ) : (
            <div className="flex flex-col mt-1">
              {lista_ativa.map((item, idx) => {
                const esta_selecionado = idx === indice_selecionado;
                const regex_nome =
                  !mostrando_recentes && regex_exato
                    ? encontrarIndiceSemAcento(item.nome, termo_raw) !== -1
                      ? regex_exato
                      : (regex_truncado ?? regex_exato)
                    : null;

                return (
                  <a
                    key={`${item.categoria}-${item.id}-${idx}`}
                    ref={(el) => {
                      item_refs.current[idx] = el;
                    }}
                    href={item.link}
                    onMouseEnter={() => setIndiceSelecionado(idx)}
                    onClick={(e) => {
                      e.preventDefault();
                      abrirResultado(item);
                    }}
                    className="py-1 px-1"
                  >
                    <PaperDiv
                      className={`group flex flex-col py-2.5 px-3 text-left shadow-none! transition-all ${esta_selecionado
                          ? "bg-[linear-gradient(rgba(253,224,71,0.22),rgba(253,224,71,0.22)),url(/assets/paper.png)] dark:bg-none! dark:bg-emerald-500/20! dark:border-emerald-400!"
                          : ""
                        }`}
                    >
                      <div className="flex justify-between items-center gap-2 w-full min-w-0">
                        <span className="text-sm text-black/90 font-special truncate">
                          <HighlightText text={item.nome} regex={regex_nome} markClassName={MARK_SEARCH_CLASS} />
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <CopyButton item={item.rawItem} categoria={item.categoria} compact />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              onClose();
                              abrirPinEscudo(item.categoria, item.id, item.nome);
                            }}
                            title="Fixar no Escudo do Mestre"
                            aria-label="Fixar no Escudo do Mestre"
                            className="p-1 text-gray-500 hover:text-gray-900 hover:bg-gray-200 dark:text-zinc-400 dark:hover:text-emerald-300 dark:hover:bg-zinc-800 rounded cursor-pointer"
                          >
                            <ShieldPlus className="size-3.5" />
                          </button>
                          <span className="text-[10px] uppercase font-daisy bg-black text-white px-2 py-0.5 shrink-0">
                            {item.globalType}
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-black/60 mt-0.5 line-clamp-2 max-w-full">
                        {renderSnippet(item.descricaoLimpa)}
                      </div>
                    </PaperDiv>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-black px-3 py-1.5 flex justify-between items-center text-xs font-daisy text-white shrink-0">
          <span>
            {mostrando_recentes
              ? `${recentes_resolvidos.length} recente(s)`
              : `${resultados.length} resultado(s)`}
          </span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="bg-white text-black px-1 font-mono text-[9px]">↑↓</kbd> Navegar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-white text-black px-1 font-mono text-[9px]">ENTER</kbd> Abrir
            </span>
            <span className="flex items-center gap-1">
              <kbd className="bg-white text-black px-1 font-mono text-[9px]">ESC</kbd> Fechar
            </span>
          </div>
        </div>
      </FolderDiv>
    </div>
  );
}

export default function GlobalSearch() {
  const { poderes, rituais, equipamentos, origens, trilhas, regras, ameacas } = useData();
  const [is_open, setIsOpen] = useState(false);
  const [ja_abriu, setJaAbriu] = useState(false);

  const abrirModal = useCallback(() => {
    setJaAbriu(true);
    setIsOpen(true);
  }, []);

  const fecharModal = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setJaAbriu(true);
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape" && is_open) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("open-global-search", abrirModal);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("open-global-search", abrirModal);
    };
  }, [is_open, abrirModal]);

  const dados_globais = useMemo<ItemGlobal[]>(() => {
    if (!ja_abriu) return [];
    const montar = (
      id: string,
      categoria: Categoria,
      nome: string,
      descricao_bruta: string | null | undefined,
      global_type: string,
      link: string,
      raw_item: Record<string, unknown>
    ): ItemGlobal => {
      const descricao_limpa = removerMarkdown(descricao_bruta ?? "");
      return {
        id,
        categoria,
        nome,
        descricaoLimpa: descricao_limpa,
        nomeNorm: normalizarTexto(nome),
        descricaoNorm: normalizarTexto(descricao_limpa),
        globalType: global_type,
        link,
        rawItem: raw_item,
      };
    };

    return [
      ...origens.map((item) =>
        montar(
          item.id,
          "origens",
          item.nome,
          [item.descricao, item.tecnicaDescricao].filter(Boolean).join(" — "),
          "Origem",
          obterLinkDiretoItem("origens", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...poderes.map((item) =>
        montar(
          item.id,
          "poderes",
          item.nome,
          [item.descricao, item.afinidade].filter(Boolean).join(" — "),
          "Poder",
          obterLinkDiretoItem("poderes", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...trilhas.map((item) =>
        montar(
          item.id,
          "trilhas",
          item.nome,
          [item.descricao, item.especial, item.nex10, item.nex40, item.nex65, item.nex99]
            .filter(Boolean)
            .join(" — "),
          "Trilha",
          obterLinkDiretoItem("trilhas", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...equipamentos.map((item) =>
        montar(
          item.id,
          "equipamentos",
          item.nome,
          item.descricao,
          "Equipamento",
          obterLinkDiretoItem("equipamentos", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...rituais.map((item) =>
        montar(
          item.id,
          "rituais",
          item.nome,
          item.descricao,
          "Ritual",
          obterLinkDiretoItem("rituais", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...regras.map((item) =>
        montar(
          item.id,
          "regras",
          item.nome,
          item.descricao,
          "Regra",
          obterLinkDiretoItem("regras", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
      ...ameacas.map((item) =>
        montar(
          item.id,
          "ameacas",
          item.nome,
          [
            `${item.tipo} • ${item.tamanho} (VD ${item.vd})`,
            item.apresentacao ?? "",
            ...(item.blocos ?? []).map((b) => `${b.titulo}: ${b.descricao}`),
            item.observacoes ?? "",
          ]
            .filter(Boolean)
            .join(" — "),
          "Ameaça",
          obterLinkDiretoItem("ameacas", item.id),
          item as unknown as Record<string, unknown>
        )
      ),
    ];
  }, [ja_abriu, poderes, rituais, equipamentos, origens, trilhas, regras, ameacas]);

  const dados_por_chave = useMemo(() => {
    const mapa = new Map<string, ItemGlobal>();
    for (const d of dados_globais) mapa.set(chaveItem(d.categoria, d.id), d);
    return mapa;
  }, [dados_globais]);

  const indice_global = useMemo(
    () => criarIndiceBusca(dados_globais, (item) => [item.nome, item.descricaoLimpa]),
    [dados_globais]
  );

  // Desmontar o corpo ao fechar reseta busca/filtro/seleção mantendo os índices e caches Fuse vivos acima
  if (!is_open) return null;

  return (
    <GlobalSearchModal
      dadosGlobais={dados_globais}
      dadosPorChave={dados_por_chave}
      indiceGlobal={indice_global}
      onClose={fecharModal}
    />
  );
}
