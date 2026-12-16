export type CategoriaTooltip =
    | "condicoes"
    | "rituais"
    | "poderes"
    | "regras"
    | "trilhas"
    | "origens"
    | "equipamentos"
    | "ameacas";

export interface PreferenciasTooltips {
    habilitado: boolean;
    modoAbertura: "hover" | "clique";
    categorias: Record<CategoriaTooltip, boolean>;
}

export interface PreferenciasUsuario {
    tooltips: PreferenciasTooltips;
    clickToRoll: boolean;
}

export const CHAVE_PREFERENCIAS = "vdo-preferencias";

export const CATEGORIAS_TOOLTIP_META: {
    id: CategoriaTooltip;
    label: string;
    descricao: string;
}[] = [
    {
        id: "condicoes",
        label: "Condições",
        descricao: "Detecta sempre, incluindo flexões (ex.: abalado/a, sangrando).",
    },
    {
        id: "rituais",
        label: "Rituais",
        descricao: "Nomes de rituais citados em poderes, trilhas, ameaças e regras.",
    },
    {
        id: "poderes",
        label: "Poderes",
        descricao: "Poderes gerais, de classe e paranormais mencionados no texto.",
    },
    {
        id: "regras",
        label: "Regras",
        descricao: "Outras regras do sistema (exceto condições).",
    },
    {
        id: "trilhas",
        label: "Trilhas",
        descricao: "Referências a trilhas de classes.",
    },
    {
        id: "origens",
        label: "Origens",
        descricao: "Referências a origens.",
    },
    {
        id: "equipamentos",
        label: "Equipamentos",
        descricao: "Armas, proteções, itens amaldiçoados, modificações e maldições.",
    },
    {
        id: "ameacas",
        label: "Ameaças",
        descricao: "Criaturas e NPCs citados em descrições ou habilidades.",
    },
];

export const PREFERENCIAS_PADRAO: PreferenciasUsuario = {
    clickToRoll: true,
    tooltips: {
        habilitado: true,
        modoAbertura: "hover",
        categorias: {
            condicoes: true,
            rituais: true,
            poderes: true,
            regras: true,
            trilhas: true,
            origens: true,
            equipamentos: true,
            ameacas: true,
        },
    },
};

export function normalizarPreferencias(bruto: unknown): PreferenciasUsuario {
    if (!bruto || typeof bruto !== "object") {
        return structuredClone(PREFERENCIAS_PADRAO);
    }

    const obj = bruto as Partial<PreferenciasUsuario>;
    const tooltips_bruto = obj.tooltips;

    const categorias_normalizadas: Record<CategoriaTooltip, boolean> = {
        ...PREFERENCIAS_PADRAO.tooltips.categorias,
    };

    if (tooltips_bruto?.categorias && typeof tooltips_bruto.categorias === "object") {
        for (const key of Object.keys(categorias_normalizadas) as CategoriaTooltip[]) {
            const valor = (tooltips_bruto.categorias as Record<string, unknown>)[key];
            if (typeof valor === "boolean") {
                categorias_normalizadas[key] = valor;
            }
        }
    }

    return {
        clickToRoll:
            typeof obj.clickToRoll === "boolean"
                ? obj.clickToRoll
                : PREFERENCIAS_PADRAO.clickToRoll,
        tooltips: {
            habilitado:
                typeof tooltips_bruto?.habilitado === "boolean"
                    ? tooltips_bruto.habilitado
                    : PREFERENCIAS_PADRAO.tooltips.habilitado,
            modoAbertura:
                tooltips_bruto?.modoAbertura === "clique" ? "clique" : "hover",
            categorias: categorias_normalizadas,
        },
    };
}

export function carregarPreferencias(): PreferenciasUsuario {
    try {
        const salvo = localStorage.getItem(CHAVE_PREFERENCIAS);
        if (!salvo) return structuredClone(PREFERENCIAS_PADRAO);
        return normalizarPreferencias(JSON.parse(salvo));
    } catch {
        return structuredClone(PREFERENCIAS_PADRAO);
    }
}

export function salvarPreferencias(preferencias: PreferenciasUsuario): void {
    try {
        localStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(preferencias));
    } catch {
        // Ignora falha de quota
    }
}
