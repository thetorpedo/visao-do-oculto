import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Trilha } from "@/lib/schemas";
import CatalogPage from "@/components/catalog/catalog-page";

const CONFIGS_FILTRO: ConfigFiltro[] = [
    {
        id: "tipo",
        label: "Classes",
        opcoes: ["Geral", "Combatente", "Especialista", "Ocultista", "Sobrevivente"],
    },
    {
        id: "fonteLivro",
        label: "Fontes",
        opcoes: "auto",
    },
];

const extrairCamposBusca = (trilha: Trilha) => [
    trilha.nome,
    trilha.descricao,
    trilha.especial,
    trilha.nex10,
    trilha.nex40,
    trilha.nex65,
    trilha.nex99,
];

export default function Trilhas() {
    const { trilhas } = useData();

    return (
        <CatalogPage
            categoria="trilhas"
            itens={trilhas}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            labelPlural="trilhas"
            mensagemVazia="Nenhuma trilha encontrada com esses termos."
        />
    );
}
