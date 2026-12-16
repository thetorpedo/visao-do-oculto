import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, Clock, Compass, Shield } from "lucide-react";
import { useFavoritos } from "@/context/favoritos-context";
import {
    carregarEstadoEscudo,
    EVENTO_ESCUDO_ATUALIZADO,
    salvarEstadoEscudo,
    type EstadoEscudo,
} from "@/lib/escudo-storage";
import {
    carregarRecentes,
    EVENTO_RECENTES_ATUALIZADO,
    obterLinkDiretoItem,
    type ItemRecenteSalvo,
} from "@/lib/recentes";
import InfoPanel from "./info-panel";

const ATALHOS_SECOES = [
    { to: "/poderes", label: "Poderes" },
    { to: "/rituais", label: "Rituais" },
    { to: "/equipamentos", label: "Equipamentos" },
    { to: "/ameacas", label: "Ameaças" },
    { to: "/regras", label: "Regras" },
    { to: "/escudo", label: "Escudo do Mestre" },
];

export default function QuickAccessPanel() {
    const navigate = useNavigate();
    const { grupos, favoritos } = useFavoritos();

    const [recentes, setRecentes] = useState<ItemRecenteSalvo[]>(carregarRecentes);
    const [escudo, setEscudo] = useState<EstadoEscudo>(carregarEstadoEscudo);

    useEffect(() => {
        const atualizarRecentes = () => setRecentes(carregarRecentes());
        const atualizarEscudo = () => setEscudo(carregarEstadoEscudo());

        window.addEventListener(EVENTO_RECENTES_ATUALIZADO, atualizarRecentes);
        window.addEventListener(EVENTO_ESCUDO_ATUALIZADO, atualizarEscudo);
        return () => {
            window.removeEventListener(EVENTO_RECENTES_ATUALIZADO, atualizarRecentes);
            window.removeEventListener(EVENTO_ESCUDO_ATUALIZADO, atualizarEscudo);
        };
    }, []);

    const contagem_por_grupo = useMemo(() => {
        const mapa = new Map<string, number>();
        for (const f of favoritos) {
            for (const gid of f.grupoIds) {
                mapa.set(gid, (mapa.get(gid) ?? 0) + 1);
            }
        }
        return mapa;
    }, [favoritos]);

    const tem_recentes = recentes.length > 0;
    const tem_colecoes = grupos.length > 0;
    const mesas_com_conteudo = useMemo(
        () =>
            escudo.paineis.filter((p) =>
                p.slots.some((s) => s.conteudo && s.conteudo.abas.length > 0)
            ),
        [escudo]
    );
    const tem_escudo = mesas_com_conteudo.length > 0 || escudo.paineis.length > 1;
    const tem_algo_personalizado = tem_recentes || tem_colecoes || tem_escudo;

    const abrirMesaEscudo = (painelId: string) => {
        const atual = carregarEstadoEscudo();
        if (atual.ativoId !== painelId) {
            salvarEstadoEscudo({ ...atual, ativoId: painelId }, "home-shortcut");
        }
        navigate("/escudo");
    };

    return (
        <InfoPanel title="Acesso Rápido">
            <div className="space-y-4">
                {tem_recentes && (
                    <div className="space-y-2">
                        <p className="flex items-center gap-1.5 font-special text-xs uppercase tracking-wider text-gray-700">
                            <Clock className="size-3.5" /> Acessados recentemente
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {recentes.slice(0, 8).map((r) => (
                                <Link
                                    key={`${r.categoria}:${r.id}`}
                                    to={obterLinkDiretoItem(r.categoria, r.id)}
                                    className="inline-flex items-center gap-1.5 border border-dashed border-gray-500 bg-white/70 hover:bg-white hover:border-gray-900 px-2 py-1 text-xs transition-colors max-w-full"
                                >
                                    <span className="font-special text-gray-900 truncate max-w-44">
                                        {r.nome}
                                    </span>
                                    <span className="bg-black text-white px-1 py-px font-daisy text-[9px] uppercase shrink-0">
                                        {r.globalType}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {tem_colecoes && (
                    <div className="space-y-2 border-t border-dashed border-black/15 pt-3 first:border-t-0 first:pt-0">
                        <p className="flex items-center gap-1.5 font-special text-xs uppercase tracking-wider text-gray-700">
                            <Bookmark className="size-3.5" /> Suas Coleções
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {grupos.slice(0, 8).map((g) => (
                                <Link
                                    key={g.id}
                                    to={`/colecoes?grupo=${encodeURIComponent(g.id)}`}
                                    className="inline-flex items-center gap-1.5 border border-gray-500 bg-white/70 hover:bg-white hover:border-gray-900 px-2.5 py-1 text-xs transition-colors"
                                >
                                    <span className="font-special text-gray-900 truncate max-w-40">
                                        {g.nome}
                                    </span>
                                    <span className="font-mono text-[10px] bg-black/10 px-1 text-gray-700">
                                        {contagem_por_grupo.get(g.id) ?? 0}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {tem_escudo && (
                    <div className="space-y-2 border-t border-dashed border-black/15 pt-3 first:border-t-0 first:pt-0">
                        <p className="flex items-center gap-1.5 font-special text-xs uppercase tracking-wider text-gray-700">
                            <Shield className="size-3.5" /> Mesas do Escudo
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {escudo.paineis.slice(0, 6).map((p) => {
                                const abas_count = p.slots.reduce(
                                    (acc, s) => acc + (s.conteudo?.abas.length ?? 0),
                                    0
                                );
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => abrirMesaEscudo(p.id)}
                                        className="inline-flex items-center gap-1.5 border border-gray-500 bg-white/70 hover:bg-white hover:border-gray-900 px-2.5 py-1 text-xs transition-colors cursor-pointer"
                                    >
                                        <span className="font-special text-gray-900 truncate max-w-40">
                                            {p.nome}
                                        </span>
                                        <span className="font-mono text-[10px] bg-black/10 px-1 text-gray-700">
                                            {abas_count} {abas_count === 1 ? "aba" : "abas"}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {!tem_algo_personalizado && (
                    <div className="space-y-3">
                        <p className="text-xs text-gray-600 leading-relaxed">
                            Itens acessados pela busca, suas coleções salvas e mesas do Escudo aparecerão aqui automaticamente para acesso em 1 clique.
                        </p>
                        <div className="space-y-1.5">
                            <p className="flex items-center gap-1.5 font-special text-xs uppercase tracking-wider text-gray-700">
                                <Compass className="size-3.5" /> Seções
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {ATALHOS_SECOES.map((s) => (
                                    <Link
                                        key={s.to}
                                        to={s.to}
                                        className="border border-dashed border-gray-500 bg-white/70 hover:bg-white hover:border-gray-900 px-2.5 py-1 font-special text-xs uppercase text-gray-900 transition-colors"
                                    >
                                        {s.label}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </InfoPanel>
    );
}
