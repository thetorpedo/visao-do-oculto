import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Poder } from "@/lib/schemas";
import CatalogPage from "@/components/catalog/catalog-page";

const CONFIGS_FILTRO: ConfigFiltro[] = [
    {
        id: "tipo",
        label: "Tipos",
        opcoes: ["Geral", "Combatente", "Especialista", "Ocultista", "Paranormal", "Sacrifício"],
    },
    {
        id: "elemento",
        label: "Elementos",
        opcoes: ["Conhecimento", "Energia", "Morte", "Sangue", "Intenção", "Transmissão"],
    },
    {
        id: "preRequisitos",
        label: "Pré-req",
        opcoes: ["Agi", "For", "Int", "Pre", "Vig", "Treinado", "Veterano", "Expert", "NEX"],
        match: "partial",
    },
    {
        id: "fonteLivro",
        label: "Fontes",
        opcoes: "auto",
    },
];

const extrairCamposBusca = (poder: Poder) => [
    poder.nome,
    poder.descricao,
    poder.preRequisitos,
    poder.afinidade,
];

export default function Poderes() {
    const { poderes } = useData();

    return (
        <CatalogPage
            categoria="poderes"
            itens={poderes}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            labelPlural="poderes"
            mensagemVazia="Nenhum poder encontrado com esses termos."
        />
    );
}
