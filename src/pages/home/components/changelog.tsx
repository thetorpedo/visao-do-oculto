export interface ChangelogEntry {
    version: string;
    date: string;
    changes: string[];
}

const MUDANCAS_V24: string[] = [
    "Tooltips automáticas para registros existentes",
    "Rolagem de dados clicável direto nos textos",
    "Comparador lado a lado de até 3 registros",
    "Anotações pessoais em qualquer registro",
    "Alternância entre visualização em Grade e Lista Compacta",
    "Ordenação nas listagens e links diretos para registros específicos",
    "Página de Coleções repaginada com agrupamento por categoria, resumo de build, exportação/importação e impressão",
    "Busca Global com filtros por categoria e histórico de recentes",
    "Botão de copiar resumo formatado nos registros",
    "Página de Configurações repaginada com preferências, detalhes de erros e Backup Completo",
    "Leitor de PDF com controles de paginação e zoom",
    "Painel de Acesso Rápido e atalhos globais de teclado (?)",
    "Melhorias no Escudo do Mestre: fixar registros direto dos cards, ameaças e condições com contador na iniciativa, e reordenação de abas",
    "Notificações, modais de confirmação e paginação progressiva para melhor desempenho (principalmente em celulares)",
];

const UPDATES_PUBLIC: ChangelogEntry[] = [
    { version: "v2.4", date: "11/12/26", changes: MUDANCAS_V24 },
    {
        version: "v2.3",
        date: "17/11/26",
        changes: ["Suporte a Ameaças", "Escudo do Mestre", "Modo Escuro", "Melhorias de interface", "Melhorias gerais"],
    },
    {
        version: "v2.2",
        date: "11/11/26",
        changes: ["Melhorias de interface", "Editor de markdown"],
    },
    {
        version: "v2.1",
        date: "01/09/26",
        changes: ["Interface de criação, edição e exclusão de registros", "Melhorias gerais", "Refatoração do código"],
    },
    {
        version: "v2.0",
        date: "01/07/26",
        changes: ["Primeira versão pública!"],
    },
];

const UPDATES_PRIVATE: ChangelogEntry[] = [
    { version: "v2.4", date: "11/12/26", changes: MUDANCAS_V24 },
    {
        version: "v2.3",
        date: "17/11/26",
        changes: ["Suporte a Ameaças", "Escudo do Mestre", "Modo Escuro", "Melhorias de interface", "Melhorias gerais"],
    },
    {
        version: "v2.2",
        date: "11/11/26",
        changes: ["Adicionado conteúdo do AS9", "Melhorias de interface", "Editor de markdown"],
    },
    {
        version: "v2.1",
        date: "01/09/26",
        changes: ["Adicionado conteúdo do AS7", "Interface de criação, edição e exclusão de registros", "Melhorias gerais", "Refatoração do código"],
    },
    {
        version: "v2.0",
        date: "01/07/26",
        changes: ["Muitas melhorias", "Versão pública"],
    },
    {
        version: "v1.3",
        date: "25/06/26",
        changes: ["Adicionado conteúdo do AS6", "Atualizado conteúdo do AS5 1.1"],
    },
    {
        version: "v1.2",
        date: "27/05/26",
        changes: ["Adicionado conteúdo do AS5"],
    },
    {
        version: "v1.1",
        date: "19/05/26",
        changes: ["Adicionado rituais"],
    },
    {
        version: "v1.0",
        date: "14/05/26",
        changes: ["Primeira versão pública!"],
    },
    {
        version: "v0.1",
        date: "04/05/26",
        changes: ["Comecei a desenvolver"],
    },
];

export default function ChangelogList({ isPrivate }: { isPrivate: boolean }) {
    const entradas = isPrivate ? UPDATES_PRIVATE : UPDATES_PUBLIC;

    return (
        <div className="flex flex-col gap-4">
            {entradas.map((entrada) => (
                <div key={entrada.version} className="border-b border-dashed border-gray-400/60 pb-3 last:border-b-0 last:pb-0">
                    <div className="mb-1.5 flex flex-wrap items-baseline gap-2">
                        <span className="font-bold px-1 font-special text-gray-900">
                            {entrada.version}
                        </span>
                        <span className="font-daisy text-sm text-gray-500">({entrada.date})</span>
                    </div>
                    <ul className="list-outside list-disc space-y-1 pl-5 text-sm text-gray-800 marker:text-gray-500">
                        {entrada.changes.map((mudanca, indice) => (
                            <li key={indice} className="leading-snug">
                                {mudanca}
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}
