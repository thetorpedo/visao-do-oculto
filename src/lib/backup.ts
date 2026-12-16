import type { FonteConfig, RegistroComId } from "@/context/data-context";
import {
    CATEGORIAS,
    baixarJson,
    criarMapaCategoriasVazio,
    type Categoria,
    type Favorito,
    type Grupo,
} from "@/lib/categorias";
import { normalizarEstadoEscudo, type EstadoEscudo } from "@/lib/escudo-storage";
import { normalizarPreferencias, type PreferenciasUsuario } from "@/lib/preferencias";
import type { MapaNotas } from "@/stores/use-notas";
import type { Tema } from "@/context/ui-context";

export { baixarJson };

export interface DadosBackupBruto {
    arquivos: Record<string, unknown[]>;
    overrides: Record<Categoria, RegistroComId[]>;
    exclusoes: Record<Categoria, string[]>;
    fontes: Omit<FonteConfig, "arquivo">[];
}

export interface BackupCompletoV1 {
    __visaoBackupVersion: 1;
    exportadoEm: string;
    dados?: DadosBackupBruto;
    colecoes?: {
        grupos: Grupo[];
        favoritos: Favorito[];
    };
    escudo?: EstadoEscudo;
    notas?: MapaNotas;
    preferencias?: {
        tema: Tema;
        preferencias: PreferenciasUsuario;
    };
}

export interface SelecaoRestauracao {
    dados: boolean;
    colecoes: boolean;
    escudo: boolean;
    notas: boolean;
    preferencias: boolean;
}

export function criarSelecaoRestauracaoPadrao(resumo: ResumoBackup): SelecaoRestauracao {
    return {
        dados:
            resumo.totalRegistros > 0 ||
            resumo.totalOverrides > 0 ||
            resumo.totalExclusoes > 0 ||
            resumo.totalFontes > 0,
        colecoes: resumo.totalGrupos > 0 || resumo.totalFavoritos > 0,
        escudo: resumo.totalPaineisEscudo > 0,
        notas: resumo.totalNotas > 0,
        preferencias: resumo.temPreferencias,
    };
}

export interface ResumoBackup {
    tipo: "completo" | "legado-multi" | "invalido";
    exportadoEm?: string;
    totalRegistros: number;
    totalArquivos: number;
    totalOverrides: number;
    totalExclusoes: number;
    totalFontes: number;
    totalGrupos: number;
    totalFavoritos: number;
    totalPaineisEscudo: number;
    totalNotas: number;
    temPreferencias: boolean;
    backup?: BackupCompletoV1;
    legadoJson?: Record<string, unknown>;
    erro?: string;
}

function criarResumoInvalido(erro: string): ResumoBackup {
    return {
        tipo: "invalido",
        totalRegistros: 0,
        totalArquivos: 0,
        totalOverrides: 0,
        totalExclusoes: 0,
        totalFontes: 0,
        totalGrupos: 0,
        totalFavoritos: 0,
        totalPaineisEscudo: 0,
        totalNotas: 0,
        temPreferencias: false,
        erro,
    };
}

function isObjetoRegistro(valor: unknown): valor is Record<string, unknown> {
    return Boolean(valor && typeof valor === "object" && !Array.isArray(valor));
}

function filtrarGruposValidos(lista: unknown): Grupo[] {
    if (!Array.isArray(lista)) return [];
    return lista.filter(
        (item): item is Grupo =>
            isObjetoRegistro(item) &&
            typeof item.id === "string" &&
            typeof item.nome === "string" &&
            typeof item.criadoEm === "number"
    );
}

function filtrarFavoritosValidos(lista: unknown): Favorito[] {
    if (!Array.isArray(lista)) return [];
    const categorias_validas = new Set<string>(CATEGORIAS);
    return lista.filter(
        (item): item is Favorito =>
            isObjetoRegistro(item) &&
            typeof item.id === "string" &&
            typeof item.itemId === "string" &&
            typeof item.categoria === "string" &&
            categorias_validas.has(item.categoria) &&
            Array.isArray(item.grupoIds) &&
            typeof item.adicionadoEm === "number"
    );
}

function filtrarFontesValidas(lista: unknown): Omit<FonteConfig, "arquivo">[] {
    if (!Array.isArray(lista)) return [];
    return lista
        .filter(
            (item): item is Record<string, unknown> =>
                isObjetoRegistro(item) && typeof item.id === "string" && typeof item.offset === "number"
        )
        .map((item) => ({
            id: item.id as string,
            offset: item.offset as number,
            tipo: item.tipo === "visual" ? "visual" : "dados",
            ...(typeof item.nomeArquivo === "string" ? { nomeArquivo: item.nomeArquivo } : {}),
            ...(typeof item.label === "string" ? { label: item.label } : {}),
        }));
}

export function montarBackupCompleto(params: {
    dados: DadosBackupBruto;
    grupos: Grupo[];
    favoritos: Favorito[];
    escudo: EstadoEscudo;
    notas: MapaNotas;
    tema: Tema;
    preferencias: PreferenciasUsuario;
}): BackupCompletoV1 {
    return {
        __visaoBackupVersion: 1,
        exportadoEm: new Date().toISOString(),
        dados: params.dados,
        colecoes: {
            grupos: params.grupos,
            favoritos: params.favoritos,
        },
        escudo: params.escudo,
        notas: params.notas,
        preferencias: {
            tema: params.tema,
            preferencias: params.preferencias,
        },
    };
}

export function inspecionarBackupTexto(texto: string): ResumoBackup {
    let parsed: unknown;
    try {
        parsed = JSON.parse(texto);
    } catch {
        return criarResumoInvalido("O arquivo não é um JSON válido.");
    }

    if (!isObjetoRegistro(parsed)) {
        return criarResumoInvalido(
            "Formato não reconhecido como backup. Para importar uma única categoria, use a aba Dados JSON."
        );
    }

    if (parsed.__visaoBackupVersion === 1) {
        const dados_brutos = isObjetoRegistro(parsed.dados) ? parsed.dados : null;
        const arquivos_brutos = dados_brutos && isObjetoRegistro(dados_brutos.arquivos) ? dados_brutos.arquivos : {};
        const arquivos: Record<string, unknown[]> = {};
        for (const [chave, lista] of Object.entries(arquivos_brutos)) {
            if (Array.isArray(lista)) arquivos[chave] = lista;
        }

        const total_arquivos = Object.keys(arquivos).length;
        const total_registros = Object.values(arquivos).reduce((acc, lista) => acc + lista.length, 0);

        const overrides_brutos = dados_brutos && isObjetoRegistro(dados_brutos.overrides) ? dados_brutos.overrides : null;
        const exclusoes_brutas = dados_brutos && isObjetoRegistro(dados_brutos.exclusoes) ? dados_brutos.exclusoes : null;

        const overrides = criarMapaCategoriasVazio<RegistroComId[]>(() => []);
        const exclusoes = criarMapaCategoriasVazio<string[]>(() => []);
        let total_overrides = 0;
        let total_exclusoes = 0;

        for (const categoria of CATEGORIAS) {
            const lista_ov = overrides_brutos?.[categoria];
            if (Array.isArray(lista_ov)) {
                overrides[categoria] = lista_ov.filter(
                    (item): item is RegistroComId => isObjetoRegistro(item) && typeof item.id === "string"
                );
                total_overrides += overrides[categoria].length;
            }
            const lista_ex = exclusoes_brutas?.[categoria];
            if (Array.isArray(lista_ex)) {
                exclusoes[categoria] = lista_ex.filter((id): id is string => typeof id === "string");
                total_exclusoes += exclusoes[categoria].length;
            }
        }

        const fontes = filtrarFontesValidas(dados_brutos?.fontes);
        const colecoes_brutas = isObjetoRegistro(parsed.colecoes) ? parsed.colecoes : null;
        const grupos = filtrarGruposValidos(colecoes_brutas?.grupos);
        const favoritos = filtrarFavoritosValidos(colecoes_brutas?.favoritos);
        const escudo_normalizado = normalizarEstadoEscudo(parsed.escudo);
        const notas_brutas: MapaNotas | undefined = isObjetoRegistro(parsed.notas)
            ? (parsed.notas as MapaNotas)
            : undefined;
        const total_notas = notas_brutas ? Object.keys(notas_brutas).length : 0;
        const preferencias_brutas = isObjetoRegistro(parsed.preferencias) ? parsed.preferencias : null;

        const backup_normalizado: BackupCompletoV1 = {
            __visaoBackupVersion: 1,
            exportadoEm: typeof parsed.exportadoEm === "string" ? parsed.exportadoEm : new Date().toISOString(),
            dados: dados_brutos ? { arquivos, overrides, exclusoes, fontes } : undefined,
            colecoes: colecoes_brutas ? { grupos, favoritos } : undefined,
            escudo: escudo_normalizado ?? undefined,
            notas: notas_brutas,
            preferencias: preferencias_brutas
                ? {
                      tema: preferencias_brutas.tema === "estrangeiro" ? "estrangeiro" : "claro",
                      preferencias: normalizarPreferencias(preferencias_brutas.preferencias),
                  }
                : undefined,
        };

        return {
            tipo: "completo",
            exportadoEm: backup_normalizado.exportadoEm,
            totalRegistros: total_registros,
            totalArquivos: total_arquivos,
            totalOverrides: total_overrides,
            totalExclusoes: total_exclusoes,
            totalFontes: fontes.length,
            totalGrupos: grupos.length,
            totalFavoritos: favoritos.length,
            totalPaineisEscudo: escudo_normalizado?.paineis.length ?? 0,
            totalNotas: total_notas,
            temPreferencias: Boolean(preferencias_brutas),
            backup: backup_normalizado,
        };
    }

    // Compatibilidade com pacote legado (exportarPacote antigo: { poderes: [...], rituais: [...], fontes: [...] })
    const tem_categoria_legada = CATEGORIAS.some((categoria) => Array.isArray(parsed[categoria]));
    if (tem_categoria_legada) {
        const total_registros = CATEGORIAS.reduce(
            (acc, categoria) => acc + (Array.isArray(parsed[categoria]) ? (parsed[categoria] as unknown[]).length : 0),
            0
        );
        const total_fontes = Array.isArray(parsed.fontes) ? parsed.fontes.length : 0;

        return {
            tipo: "legado-multi",
            totalRegistros: total_registros,
            totalArquivos: CATEGORIAS.filter(
                (categoria) => Array.isArray(parsed[categoria]) && (parsed[categoria] as unknown[]).length > 0
            ).length,
            totalOverrides: 0,
            totalExclusoes: 0,
            totalFontes: total_fontes,
            totalGrupos: 0,
            totalFavoritos: 0,
            totalPaineisEscudo: 0,
            totalNotas: 0,
            temPreferencias: false,
            legadoJson: parsed,
        };
    }

    return criarResumoInvalido("Arquivo JSON não contém dados de backup do Visão do Oculto.");
}
