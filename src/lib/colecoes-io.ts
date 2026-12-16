import { baixarJson, type Categoria, type Favorito, type Grupo } from "@/lib/categorias";
import type { Ameaca, Equipamento, Origem, Poder, Regra, Ritual, Trilha } from "@/lib/schemas";

export const ORDEM_CATEGORIAS_COLECAO: { id: Categoria; label: string }[] = [
    { id: "origens", label: "Origens" },
    { id: "trilhas", label: "Trilhas" },
    { id: "poderes", label: "Poderes" },
    { id: "rituais", label: "Rituais" },
    { id: "equipamentos", label: "Equipamentos" },
    { id: "regras", label: "Regras" },
    { id: "ameacas", label: "Ameaças" },
];

export interface ItemColecaoExportado {
    categoria: Categoria;
    itemId: string;
    nome?: string;
}

export interface ColecaoExportadaV1 {
    __visaoColecaoVersion: 1;
    nome: string;
    exportadoEm: string;
    itens: ItemColecaoExportado[];
}

export interface ResumoBuild {
    totalItens: number;
    totalOrigens: number;
    origensNomes: string[];
    periciasOrigens: string[];
    totalTrilhas: number;
    trilhasPorClasse: Record<string, number>;
    totalPoderes: number;
    poderesPorTipo: Record<string, number>;
    poderesPorElemento: Record<string, number>;
    espacoTotal: number;
    totalEquipamentos: number;
    totalModMaldicoes: number;
    categoriasEquipamento: Record<"0" | "I" | "II" | "III" | "IV", number>;
    totalRituais: number;
    rituaisPorCirculo: Record<1 | 2 | 3 | 4, number>;
    rituaisPorElemento: Record<string, number>;
    totalRegras: number;
    regrasPorCategoria: Record<string, number>;
    totalAmeacas: number;
    vdTotal: number;
    vdMin: number | null;
    vdMax: number | null;
    ameacasPorElemento: Record<string, number>;
}

const CATEGORIAS_VALIDAS = new Set<string>([
    "poderes",
    "rituais",
    "equipamentos",
    "origens",
    "trilhas",
    "regras",
    "ameacas",
]);

function slugify(texto: string): string {
    return (
        texto
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "colecao"
    );
}

export function exportarColecaoJson(
    grupo: Grupo | null,
    favoritosLista: Favorito[],
    itensPorChave: Map<string, Record<string, unknown>>
): void {
    const nome = grupo?.nome ?? "Todas as Coleções";
    const payload: ColecaoExportadaV1 = {
        __visaoColecaoVersion: 1,
        nome,
        exportadoEm: new Date().toISOString(),
        itens: favoritosLista.map((f) => {
            const item = itensPorChave.get(`${f.categoria}:${f.itemId}`);
            return {
                categoria: f.categoria,
                itemId: f.itemId,
                nome: typeof item?.nome === "string" ? item.nome : undefined,
            };
        }),
    };

    baixarJson(payload, `colecao-${slugify(nome)}.json`);
}

export function lerColecaoJson(
    texto: string
): { ok: true; colecao: ColecaoExportadaV1 } | { ok: false; erro: string } {
    let parsed: unknown;
    try {
        parsed = JSON.parse(texto);
    } catch {
        return { ok: false, erro: "O arquivo não é um JSON válido." };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { ok: false, erro: "Formato inválido para coleção." };
    }

    const obj = parsed as Partial<ColecaoExportadaV1>;
    if (obj.__visaoColecaoVersion !== 1 || !Array.isArray(obj.itens)) {
        return {
            ok: false,
            erro: "Este JSON não corresponde a uma coleção exportada pelo Visão do Oculto.",
        };
    }

    const itens_validos: ItemColecaoExportado[] = [];
    for (const raw of obj.itens) {
        if (
            raw &&
            typeof raw === "object" &&
            typeof raw.itemId === "string" &&
            typeof raw.categoria === "string" &&
            CATEGORIAS_VALIDAS.has(raw.categoria)
        ) {
            itens_validos.push({
                categoria: raw.categoria as Categoria,
                itemId: raw.itemId,
                nome: typeof raw.nome === "string" ? raw.nome : undefined,
            });
        }
    }

    return {
        ok: true,
        colecao: {
            __visaoColecaoVersion: 1,
            nome:
                typeof obj.nome === "string" && obj.nome.trim()
                    ? obj.nome.trim()
                    : "Coleção Importada",
            exportadoEm:
                typeof obj.exportadoEm === "string" ? obj.exportadoEm : new Date().toISOString(),
            itens: itens_validos,
        },
    };
}

export function calcularResumoBuild(
    itens: { categoria: Categoria; item: Record<string, unknown> }[]
): ResumoBuild {
    const categorias_equipamento: Record<"0" | "I" | "II" | "III" | "IV", number> = {
        "0": 0,
        I: 0,
        II: 0,
        III: 0,
        IV: 0,
    };
    const rituais_por_circulo: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const rituais_por_elemento: Record<string, number> = {};
    const origens_nomes: string[] = [];
    const pericias_set = new Set<string>();
    const trilhas_por_classe: Record<string, number> = {};
    const poderes_por_tipo: Record<string, number> = {};
    const poderes_por_elemento: Record<string, number> = {};
    const regras_por_categoria: Record<string, number> = {};
    const ameacas_por_elemento: Record<string, number> = {};

    let espaco_total = 0;
    let total_equipamentos = 0;
    let total_mod_maldicoes = 0;
    let total_rituais = 0;
    let total_origens = 0;
    let total_trilhas = 0;
    let total_poderes = 0;
    let total_regras = 0;
    let total_ameacas = 0;
    let vd_total = 0;
    let vd_min: number | null = null;
    let vd_max: number | null = null;

    for (const { categoria, item } of itens) {
        if (categoria === "origens") {
            const orig = item as unknown as Origem;
            total_origens++;
            if (orig.nome) origens_nomes.push(orig.nome);
            if (orig.pericias) {
                for (const parte of orig.pericias.split(/,| e /i)) {
                    const limpa = parte.replace(/\.$/, "").trim();
                    if (limpa) pericias_set.add(limpa);
                }
            }
        } else if (categoria === "trilhas") {
            const tr = item as unknown as Trilha;
            total_trilhas++;
            const classe = tr.tipo || "Outra";
            trilhas_por_classe[classe] = (trilhas_por_classe[classe] ?? 0) + 1;
        } else if (categoria === "poderes") {
            const pod = item as unknown as Poder;
            total_poderes++;
            const tipo = pod.tipo || "Outro";
            poderes_por_tipo[tipo] = (poderes_por_tipo[tipo] ?? 0) + 1;
            if (pod.elemento) {
                poderes_por_elemento[pod.elemento] = (poderes_por_elemento[pod.elemento] ?? 0) + 1;
            }
        } else if (categoria === "equipamentos") {
            const eq = item as unknown as Equipamento;
            const tipos = Array.isArray(eq.tipo) ? eq.tipo : [String(eq.tipo ?? "")];
            const is_mod_ou_maldicao =
                tipos.includes("Modificação") || tipos.includes("Maldição");

            if (is_mod_ou_maldicao) {
                total_mod_maldicoes++;
            } else {
                total_equipamentos++;
                if (typeof eq.espaco === "number" && !Number.isNaN(eq.espaco)) {
                    espaco_total += eq.espaco;
                }
                const cat_str = String(eq.categoria ?? "").trim().toUpperCase();
                if (
                    cat_str === "0" ||
                    cat_str === "I" ||
                    cat_str === "II" ||
                    cat_str === "III" ||
                    cat_str === "IV"
                ) {
                    categorias_equipamento[cat_str]++;
                }
            }
        } else if (categoria === "rituais") {
            const rit = item as unknown as Ritual;
            total_rituais++;
            if (rit.circulo >= 1 && rit.circulo <= 4) {
                rituais_por_circulo[rit.circulo as 1 | 2 | 3 | 4]++;
            }
            for (const el of rit.elemento ?? []) {
                rituais_por_elemento[el] = (rituais_por_elemento[el] ?? 0) + 1;
            }
        } else if (categoria === "regras") {
            const reg = item as unknown as Regra;
            total_regras++;
            for (const cat_regra of reg.categoria ?? []) {
                regras_por_categoria[cat_regra] = (regras_por_categoria[cat_regra] ?? 0) + 1;
            }
        } else if (categoria === "ameacas") {
            const am = item as unknown as Ameaca;
            total_ameacas++;
            if (typeof am.vd === "number" && !Number.isNaN(am.vd)) {
                vd_total += am.vd;
                vd_min = vd_min === null ? am.vd : Math.min(vd_min, am.vd);
                vd_max = vd_max === null ? am.vd : Math.max(vd_max, am.vd);
            }
            for (const el of am.elementos ?? []) {
                ameacas_por_elemento[el] = (ameacas_por_elemento[el] ?? 0) + 1;
            }
        }
    }

    return {
        totalItens: itens.length,
        totalOrigens: total_origens,
        origensNomes: origens_nomes,
        periciasOrigens: Array.from(pericias_set),
        totalTrilhas: total_trilhas,
        trilhasPorClasse: trilhas_por_classe,
        totalPoderes: total_poderes,
        poderesPorTipo: poderes_por_tipo,
        poderesPorElemento: poderes_por_elemento,
        espacoTotal: Math.round(espaco_total * 100) / 100,
        totalEquipamentos: total_equipamentos,
        totalModMaldicoes: total_mod_maldicoes,
        categoriasEquipamento: categorias_equipamento,
        totalRituais: total_rituais,
        rituaisPorCirculo: rituais_por_circulo,
        rituaisPorElemento: rituais_por_elemento,
        totalRegras: total_regras,
        regrasPorCategoria: regras_por_categoria,
        totalAmeacas: total_ameacas,
        vdTotal: vd_total,
        vdMin: vd_min,
        vdMax: vd_max,
        ameacasPorElemento: ameacas_por_elemento,
    };
}
