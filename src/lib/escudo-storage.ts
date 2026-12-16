import type { Categoria } from "@/context/data-context";

export const GRID_COLS = 3;
export const GRID_ROWS = 2;
export const TOTAL_CELULAS = GRID_COLS * GRID_ROWS;

export const CHAVE_STORAGE_ESCUDO = "vdo-escudo-v2";
export const CHAVE_LEGADO_ESCUDO = "vdo-escudo-v1";
export const EVENTO_ESCUDO_ATUALIZADO = "vdo-escudo-updated";

export type TipoEspecial = "iniciativa" | "dados" | "condicoes" | "anotacoes";
export type DirecaoMesclagem = "baixo" | "cima" | "direita" | "esquerda";

export type ConteudoAba =
    | { tipo: "registro"; categoria: Categoria; itemId: string }
    | { tipo: TipoEspecial; dados?: unknown };

export interface AbaSlot {
    id: string;
    conteudo: ConteudoAba;
}

export interface SlotContainer {
    id: string;
    abaAtivaId: string;
    abas: AbaSlot[];
}

export interface SlotItem {
    id: string;
    col: number;
    row: number;
    colSpan: number;
    rowSpan: number;
    conteudo: SlotContainer | null;
}

export interface Painel {
    id: string;
    nome: string;
    slots: SlotItem[];
}

export interface OpcaoMesclagem {
    direcao: DirecaoMesclagem;
    rotulo: string;
    tamanhoFinal: string;
}

export interface EstadoEscudo {
    paineis: Painel[];
    ativoId: string;
}

interface SlotSalvo {
    id?: string;
    abaAtivaId?: string;
    abas?: AbaSlot[];
    tipo?: string;
    categoria?: Categoria;
    itemId?: string;
    dados?: unknown;
}

export const novoId = (): string => crypto.randomUUID();

export const criarAba = (conteudo: ConteudoAba): AbaSlot => ({
    id: novoId(),
    conteudo,
});

export function criarSlot(aba: AbaSlot): SlotContainer {
    return {
        id: novoId(),
        abaAtivaId: aba.id,
        abas: [aba],
    };
}

export function criarSlotItem(
    col: number,
    row: number,
    col_span = 1,
    row_span = 1,
    conteudo: SlotContainer | null = null
): SlotItem {
    return {
        id: novoId(),
        col,
        row,
        colSpan: col_span,
        rowSpan: row_span,
        conteudo,
    };
}

export function criarSlotsIniciais(): SlotItem[] {
    const slots_iniciais: SlotItem[] = [];
    for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
            slots_iniciais.push(criarSlotItem(c, r, 1, 1, null));
        }
    }
    return slots_iniciais;
}

export function criarPainel(nome_painel: string): Painel {
    return {
        id: novoId(),
        nome: nome_painel,
        slots: criarSlotsIniciais(),
    };
}

function normalizarSlot(dados_brutos: SlotSalvo | SlotContainer | null | undefined): SlotContainer | null {
    if (!dados_brutos) return null;

    if ("abas" in dados_brutos && Array.isArray(dados_brutos.abas) && dados_brutos.abas.length > 0) {
        const aba_ativa_id = dados_brutos.abas.some((a) => a.id === dados_brutos.abaAtivaId)
            ? dados_brutos.abaAtivaId!
            : dados_brutos.abas[0].id;
        return {
            id: dados_brutos.id ?? novoId(),
            abaAtivaId: aba_ativa_id,
            abas: dados_brutos.abas,
        };
    }

    if ("tipo" in dados_brutos && dados_brutos.tipo) {
        const conteudo = (
            dados_brutos.tipo === "registro"
                ? { tipo: "registro", categoria: dados_brutos.categoria, itemId: dados_brutos.itemId }
                : { tipo: dados_brutos.tipo, dados: dados_brutos.dados }
        ) as ConteudoAba;
        return criarSlot(criarAba(conteudo));
    }

    return null;
}

export function normalizarPainel(painel_bruto: Painel): Painel {
    if (!painel_bruto || typeof painel_bruto !== "object") return criarPainel("Mesa 1");

    const nome_normalizado =
        typeof painel_bruto.nome === "string" && painel_bruto.nome.trim() ? painel_bruto.nome.trim() : "Mesa";
    const painel_id = typeof painel_bruto.id === "string" ? painel_bruto.id : novoId();

    if (Array.isArray(painel_bruto.slots)) {
        const coordenadas_validas = painel_bruto.slots.every(
            (s) =>
                s &&
                typeof s.col === "number" &&
                typeof s.row === "number" &&
                typeof s.colSpan === "number" &&
                typeof s.rowSpan === "number"
        );

        if (coordenadas_validas) {
            const area_total = painel_bruto.slots.reduce((acc, s) => acc + s.colSpan * s.rowSpan, 0);
            if (area_total === TOTAL_CELULAS) {
                const slots_formatados = painel_bruto.slots.map((s) => ({
                    id: s.id ?? novoId(),
                    col: s.col,
                    row: s.row,
                    colSpan: s.colSpan,
                    rowSpan: s.rowSpan,
                    conteudo: normalizarSlot(s.conteudo ?? (s as unknown as SlotSalvo)),
                }));
                return { id: painel_id, nome: nome_normalizado, slots: slots_formatados };
            }
        }

        const slots_iniciais = criarSlotsIniciais();
        painel_bruto.slots.slice(0, 6).forEach((slot_bruto, idx) => {
            if (slot_bruto) {
                const container_normalizado = normalizarSlot(
                    (slot_bruto as SlotItem).conteudo !== undefined
                        ? (slot_bruto as SlotItem).conteudo
                        : (slot_bruto as unknown as SlotSalvo)
                );
                if (container_normalizado) {
                    slots_iniciais[idx].conteudo = container_normalizado;
                }
            }
        });
        return { id: painel_id, nome: nome_normalizado, slots: slots_iniciais };
    }

    return criarPainel(nome_normalizado);
}

export function normalizarEstadoEscudo(decodificado: unknown): EstadoEscudo | null {
    if (!decodificado || typeof decodificado !== "object") return null;
    const obj = decodificado as Partial<EstadoEscudo>;
    if (!Array.isArray(obj.paineis) || obj.paineis.length === 0) return null;

    const paineis: Painel[] = obj.paineis.map(normalizarPainel);
    const ativo_id = paineis.some((p) => p.id === obj.ativoId) ? obj.ativoId! : paineis[0].id;
    return { paineis, ativoId: ativo_id };
}

export function carregarEstadoEscudo(): EstadoEscudo {
    try {
        const serializado =
            localStorage.getItem(CHAVE_STORAGE_ESCUDO) ?? localStorage.getItem(CHAVE_LEGADO_ESCUDO);
        if (serializado) {
            const normalizado = normalizarEstadoEscudo(JSON.parse(serializado));
            if (normalizado) return normalizado;
        }
    } catch {
        // Inicializa novo estado em caso de falha de leitura
    }
    const painel_padrao = criarPainel("Mesa 1");
    return { paineis: [painel_padrao], ativoId: painel_padrao.id };
}

export function salvarEstadoEscudo(estado: EstadoEscudo, origem?: string): void {
    try {
        localStorage.setItem(CHAVE_STORAGE_ESCUDO, JSON.stringify(estado));
        window.dispatchEvent(
            new CustomEvent(EVENTO_ESCUDO_ATUALIZADO, { detail: { origem, estado } })
        );
    } catch {
        // Ignora falha de quota
    }
}

export function resetarEscudo(): EstadoEscudo {
    const painel_padrao = criarPainel("Mesa 1");
    const estado_limpo: EstadoEscudo = { paineis: [painel_padrao], ativoId: painel_padrao.id };
    salvarEstadoEscudo(estado_limpo, "reset");
    return estado_limpo;
}

export function restaurarEstadoEscudo(
    novoEstado: EstadoEscudo,
    modo: "mesclar" | "substituir"
): EstadoEscudo {
    const normalizado = normalizarEstadoEscudo(novoEstado);
    if (!normalizado) return carregarEstadoEscudo();

    if (modo === "substituir") {
        salvarEstadoEscudo(normalizado, "backup");
        return normalizado;
    }

    const atual = carregarEstadoEscudo();
    const ids_existentes = new Set(atual.paineis.map((p) => p.id));
    const paineis_adicionados = normalizado.paineis.map((p) =>
        ids_existentes.has(p.id) ? { ...p, id: novoId() } : p
    );
    const mesclado: EstadoEscudo = {
        paineis: [...atual.paineis, ...paineis_adicionados],
        ativoId: atual.ativoId,
    };
    salvarEstadoEscudo(mesclado, "backup");
    return mesclado;
}

export function fixarRegistroNoEscudo(
    painelId: string,
    slotId: string,
    categoria: Categoria,
    itemId: string
): { estado: EstadoEscudo; jaExistia: boolean } {
    const estado_atual = carregarEstadoEscudo();
    let ja_existia = false;

    const novos_paineis = estado_atual.paineis.map((painel) => {
        if (painel.id !== painelId) return painel;

        return {
            ...painel,
            slots: painel.slots.map((slot) => {
                if (slot.id !== slotId) return slot;

                if (slot.conteudo) {
                    const aba_existente = slot.conteudo.abas.find(
                        (a) =>
                            a.conteudo.tipo === "registro" &&
                            a.conteudo.categoria === categoria &&
                            a.conteudo.itemId === itemId
                    );
                    if (aba_existente) {
                        ja_existia = true;
                        return {
                            ...slot,
                            conteudo: {
                                ...slot.conteudo,
                                abaAtivaId: aba_existente.id,
                            },
                        };
                    }

                    const nova_aba = criarAba({ tipo: "registro", categoria, itemId });
                    return {
                        ...slot,
                        conteudo: {
                            ...slot.conteudo,
                            abaAtivaId: nova_aba.id,
                            abas: [...slot.conteudo.abas, nova_aba],
                        },
                    };
                }

                const nova_aba = criarAba({ tipo: "registro", categoria, itemId });
                return {
                    ...slot,
                    conteudo: criarSlot(nova_aba),
                };
            }),
        };
    });

    const proximo_estado: EstadoEscudo = {
        paineis: novos_paineis,
        ativoId: painelId,
    };

    salvarEstadoEscudo(proximo_estado, "pin-modal");
    return { estado: proximo_estado, jaExistia: ja_existia };
}
