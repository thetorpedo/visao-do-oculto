import { useData } from "@/context/data-context";
import type { ConfigFiltro } from "@/hooks/use-filtros";
import type { Ritual } from "@/lib/schemas";
import { ORDENACAO_RITUAIS } from "@/utils/sort-utils";
import CatalogPage from "@/components/catalog/catalog-page";

const CONFIGS_FILTRO: ConfigFiltro[] = [
    {
        id: "elemento",
        label: "Elemento",
        opcoes: ["Conhecimento", "Energia", "Morte", "Sangue", "Medo"],
        match: "array",
    },
    {
        id: "circulo",
        label: "Círculo",
        opcoes: ["1", "2", "3", "4"],
    },
    {
        id: "fonteLivro",
        label: "Fontes",
        opcoes: "auto",
    },
];

const COMPARADORES_RITUAIS: Record<string, (a: Ritual, b: Ritual) => number> = {
    "circulo-asc": (a, b) => a.circulo - b.circulo,
    "circulo-desc": (a, b) => b.circulo - a.circulo,
};

const extrairCamposBusca = (ritual: Ritual) => [
    ritual.nome,
    ritual.descricao,
    ...ritual.elemento,
    ...(ritual.aprimoramentos?.map((ap) => ap.descricao) ?? []),
];

export default function Rituais() {
    const { rituais } = useData();

    return (
        <CatalogPage
            categoria="rituais"
            itens={rituais}
            configsFiltro={CONFIGS_FILTRO}
            extrairCamposBusca={extrairCamposBusca}
            opcoesOrdenacao={ORDENACAO_RITUAIS}
            comparadoresOrdenacao={COMPARADORES_RITUAIS}
            labelPlural="rituais"
            mensagemVazia="Nenhum ritual encontrado nestas condições."
        />
    );
}
