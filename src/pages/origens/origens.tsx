import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Origem } from "@/lib/schemas";
import CatalogPage from "@/components/catalog/catalog-page";

const CONFIGS_FILTRO: ConfigFiltro[] = [
    {
        id: "pericias",
        label: "Perícias",
        opcoes: [
            "Acrobacia", "Adestramento", "Artes", "Atletismo", "Atualidades", "Ciências", "Crime",
            "Diplomacia", "Enganação", "Fortitude", "Furtividade", "Iniciativa", "Intimidação",
            "Intuição", "Investigação", "Luta", "Medicina", "Ocultismo", "Percepção", "Pilotagem",
            "Pontaria", "Profissão", "Reflexos", "Religião", "Sobrevivência", "Tática",
            "Tecnologia", "Vontade",
        ],
        match: "partial",
    },
    { id: "fonteLivro", label: "Fontes", opcoes: "auto" },
];

const extrairCamposBusca = (origem: Origem) => [
    origem.nome,
    origem.descricao,
    origem.tecnicaDescricao,
];

export default function Origens() {
    const { origens } = useData();

    return (
        <CatalogPage
            categoria="origens"
            itens={origens}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            labelPlural="origens"
            mensagemVazia="Nenhuma origem encontrada com esses termos."
        />
    );
}
