import type { Categoria } from "@/context/data-context";
import type { Ameaca, Equipamento, Origem, Poder, Regra, Ritual, Trilha } from "@/lib/schemas";

export function formatarRegistroParaCopia(
    categoria: Categoria,
    rawItem: Record<string, unknown>
): string {
    const fonte =
        rawItem.fonteLivro && rawItem.fontePagina
            ? `_${rawItem.fonteLivro}, pág. ${rawItem.fontePagina}_`
            : rawItem.fonteLivro
              ? `_${rawItem.fonteLivro}_`
              : "";

    switch (categoria) {
        case "poderes": {
            const p = rawItem as unknown as Poder;
            const tags = [p.tipo, p.elemento].filter(Boolean).join(" • ");
            const linhas = [`**${p.nome}** (${tags})`];
            if (p.preRequisitos) linhas.push(`**Pré-requisitos:** ${p.preRequisitos}`);
            linhas.push("", p.descricao);
            if (p.afinidade) linhas.push("", `**Afinidade:** ${p.afinidade}`);
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "rituais": {
            const r = rawItem as unknown as Ritual;
            const linhas = [`**${r.nome}** (${r.elemento.join(" / ")} ${r.circulo}º Círculo)`];
            const meta = [
                `Execução: ${r.execucao}`,
                `Alcance: ${r.alcance}`,
                r.alvo ? `Alvo: ${r.alvo}` : null,
                r.area ? `Área: ${r.area}` : null,
                r.duracao ? `Duração: ${r.duracao}` : null,
                r.resistencia ? `Resistência: ${r.resistencia}` : null,
            ].filter(Boolean);
            linhas.push(meta.join(" | "), "", r.descricao);
            if (r.aprimoramentos?.length) {
                linhas.push("");
                for (const ap of r.aprimoramentos) {
                    linhas.push(`**${ap.nome} (${ap.custo}):** ${ap.descricao}`);
                }
            }
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "equipamentos": {
            const e = rawItem as unknown as Equipamento;
            const tipos = Array.isArray(e.tipo) ? e.tipo.join(" • ") : String(e.tipo);
            const linhas = [`**${e.nome}** (${tipos}${e.subtipo ? ` — ${e.subtipo}` : ""})`];
            const stats = [
                e.categoria ? `Cat. ${e.categoria}` : null,
                e.espaco !== null && e.espaco !== undefined ? `Espaço ${e.espaco}` : null,
                e.dano ? `Dano ${e.dano}` : null,
                e.critico ? `Crítico ${e.critico}` : null,
                e.alcance ? `Alcance ${e.alcance}` : null,
                e.tipoDano ? `Tipo ${e.tipoDano}` : null,
                e.elemento ? `Elemento ${e.elemento}` : null,
            ].filter(Boolean);
            if (stats.length) linhas.push(stats.join(" | "));
            if (e.descricao) linhas.push("", e.descricao);
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "origens": {
            const o = rawItem as unknown as Origem;
            const linhas = [
                `**${o.nome}** (Origem)`,
                `**Perícias Treinadas:** ${o.pericias}`,
                "",
                o.descricao,
                "",
                `**${o.tecnicaNome}:** ${o.tecnicaDescricao}`,
            ];
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "trilhas": {
            const t = rawItem as unknown as Trilha;
            const linhas = [`**${t.nome}** (Trilha de ${t.tipo})`];
            if (t.descricao) linhas.push("", t.descricao);
            if (t.especial) linhas.push("", `**Especial:** ${t.especial}`);
            const l10 = t.tipo === "Sobrevivente" ? "Estágio 2" : "NEX 10%";
            const l40 = t.tipo === "Sobrevivente" ? "Estágio 4" : "NEX 40%";
            linhas.push("", `**${l10}:** ${t.nex10}`, `**${l40}:** ${t.nex40}`);
            if (t.nex65) linhas.push(`**NEX 65%:** ${t.nex65}`);
            if (t.nex99) linhas.push(`**NEX 99%:** ${t.nex99}`);
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "regras": {
            const reg = rawItem as unknown as Regra;
            const linhas = [`**${reg.nome}** (${reg.categoria.join(" • ")})`, "", reg.descricao];
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }

        case "ameacas": {
            const a = rawItem as unknown as Ameaca;
            const mach = a.machucado ?? Math.floor(a.pv / 2);
            const linhas = [
                `**${a.nome}** — VD ${a.vd} (${a.tipo} • ${a.tamanho})`,
                a.elementos.length ? `Elementos: ${a.elementos.join(", ")}` : null,
                `AGI ${a.atributos.agi ?? "—"} | FOR ${a.atributos.for ?? "—"} | INT ${a.atributos.int ?? "—"} | PRE ${a.atributos.pre ?? "—"} | VIG ${a.atributos.vig ?? "—"}`,
                `**PV:** ${a.pv} (Machucado ${mach}) | **Defesa:** ${a.defesa.valor ?? "—"} (Fort ${a.defesa.fortitude} • Ref ${a.defesa.reflexos} • Von ${a.defesa.vontade})`,
                `**Sentidos:** Perc. ${a.sentidos.percepcao ?? "—"} • Inic. ${a.sentidos.iniciativa ?? "—"} | **Desloc.:** ${a.deslocamento}`,
                a.resistencias.length ? `**Resistências:** ${a.resistencias.join(", ")}` : null,
                a.imunidades.length ? `**Imunidades:** ${a.imunidades.join(", ")}` : null,
                a.vulnerabilidades.length
                    ? `**Vulnerabilidades:** ${a.vulnerabilidades.join(", ")}`
                    : null,
            ].filter((x): x is string => x !== null);

            if (a.pericias.length) {
                linhas.push(
                    `**Perícias:** ${a.pericias.map((p) => `${p.nome} ${p.valor}`).join(", ")}`
                );
            }
            const acoes = (a.blocos ?? []).filter((b) => b.secao === "acoes");
            if (acoes.length) {
                linhas.push("", "**Ações:**");
                for (const ac of acoes) {
                    linhas.push(
                        `- ${ac.acao ? `[${ac.acao}] ` : ""}**${ac.titulo}:** ${ac.descricao}`
                    );
                }
            }
            if (fonte) linhas.push("", fonte);
            return linhas.join("\n");
        }
    }
}

export async function copiarTextoClipboard(texto: string): Promise<boolean> {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(texto);
            return true;
        }
    } catch {
        // Fallback abaixo
    }

    try {
        const ta = document.createElement("textarea");
        ta.value = texto;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}
