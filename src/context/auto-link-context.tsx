import { createContext, useContext, useMemo, type ReactNode } from "react";

interface AutoLinkContextValue {
    excludeId?: string;
    origemNome?: string;
    disableAutoLinks?: boolean;
}

const AutoLinkContext = createContext<AutoLinkContextValue>({});

export function AutoLinkProvider({
    excludeId,
    origemNome,
    disableAutoLinks,
    children,
}: AutoLinkContextValue & { children: ReactNode }) {
    const parent = useContext(AutoLinkContext);

    const value = useMemo<AutoLinkContextValue>(
        () => ({
            excludeId: excludeId ?? parent.excludeId,
            origemNome: origemNome ?? parent.origemNome,
            disableAutoLinks: disableAutoLinks ?? parent.disableAutoLinks,
        }),
        [excludeId, origemNome, disableAutoLinks, parent.excludeId, parent.origemNome, parent.disableAutoLinks]
    );

    return <AutoLinkContext.Provider value={value}>{children}</AutoLinkContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAutoLinkContext() {
    return useContext(AutoLinkContext);
}
