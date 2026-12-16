import { lazy, Suspense } from "react";
import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import Equipamentos from "@/pages/equipamentos/equipamentos";
import FolderLayout from "@/pages/folder-layout/folder-layout";
import Home from "@/pages/home/home";
import Origens from "@/pages/origens/origens";
import Poderes from "@/pages/poderes/poderes";
import Trilhas from "@/pages/trilhas/trilhas";
import Rituais from "@/pages/rituais/rituais";
import TelaImportacao from "@/pages/tela-importacao/tela-importacao";
import Favoritos from "@/pages/favoritos/favoritos";
import Regras from "@/pages/regras/regras";
import Ameacas from "@/pages/ameacas/ameacas";
import GlobalSearch from "@/components/modals/global-search";
import ReferencePopover from "@/components/modals/reference-popover";
import PinEscudoModal from "@/components/modals/pin-escudo-modal";
import DiceTray from "@/components/modals/dice-tray";
import ComparadorBar from "@/components/modals/comparador-bar";
import ComparadorModal from "@/components/modals/comparador-modal";
import ShortcutsModal from "@/components/modals/shortcuts-modal";
import ToastContainer from "@/components/modals/toast-container";
import UiTooltip from "@/components/ui/ui-tooltip";
import { useData } from "@/context/data-context";
import { UIProvider } from "@/context/ui-context";
import { useUiModals } from "@/stores/use-ui-modals";

const DocumentReader = lazy(() => import("@/components/modals/document-reader"));
const ModalCriarRegistro = lazy(() => import("@/components/modals/create/modal-create"));
const Escudo = lazy(() => import("@/pages/escudo/escudo"));
const Configuracoes = lazy(() => import("@/pages/configuracoes/configuracoes"));
const Fontes = lazy(() => import("@/pages/fontes/fontes"));

function CarregandoRota() {
    return (
        <div className="flex min-h-[50vh] items-center justify-center">
            <p className="font-special text-lg text-gray-600 dark:text-zinc-400 animate-pulse tracking-widest uppercase">
                Carregando...
            </p>
        </div>
    );
}

function GlobalModals() {
    const leitor = useUiModals((s) => s.leitor);
    const fecharLeitor = useUiModals((s) => s.fecharLeitor);
    const modal = useUiModals((s) => s.modal);
    const fecharModal = useUiModals((s) => s.fecharModal);

    return (
        <>
            {leitor.isOpen && (
                <Suspense fallback={null}>
                    <DocumentReader
                        fonteId={leitor.fonteId}
                        paginaImpressa={leitor.pagina}
                        isOpen={leitor.isOpen}
                        onClose={fecharLeitor}
                    />
                </Suspense>
            )}
            {modal.isOpen && modal.categoria && (
                <Suspense fallback={null}>
                    <ModalCriarRegistro
                        categoria={modal.categoria}
                        itemInicial={modal.itemInicial ?? undefined}
                        onClose={fecharModal}
                    />
                </Suspense>
            )}
            <ReferencePopover />
            <PinEscudoModal />
            <DiceTray />
            <ComparadorBar />
            <ComparadorModal />
            <ShortcutsModal />
            <ToastContainer />
            <UiTooltip />
        </>
    );
}

function AppRoutes() {
    const { status } = useData();

    if (status === "loading") {
        return (
            <div className="fixed inset-0 flex items-center justify-center bg-[url(/assets/paper.png)] bg-repeat bg-size-[30%]">
                <p className="font-special text-2xl text-gray-700 animate-pulse tracking-widest uppercase">
                    Carregando registros...
                </p>
            </div>
        );
    }

    if (status === "empty") {
        return (
            <>
                <TelaImportacao />
                <ToastContainer />
                <UiTooltip />
            </>
        );
    }

    return (
        <>
            <Suspense fallback={<CarregandoRota />}>
                <Routes>
                    <Route path="/" element={<FolderLayout />}>
                        <Route index element={<Home />} />
                        <Route path="/origens" element={<Origens />} />
                        <Route path="/poderes" element={<Poderes />} />
                        <Route path="/trilhas" element={<Trilhas />} />
                        <Route path="/equipamentos" element={<Equipamentos />} />
                        <Route path="/rituais" element={<Rituais />} />
                        <Route path="/regras" element={<Regras />} />
                        <Route path="/ameacas" element={<Ameacas />} />
                        <Route path="/fontes" element={<Fontes />} />
                        <Route path="/colecoes" element={<Favoritos />} />
                        <Route path="/configuracoes" element={<Configuracoes />} />
                    </Route>
                    <Route path="/escudo" element={<Escudo />} />
                </Routes>
            </Suspense>
            <GlobalSearch />
            <GlobalModals />
        </>
    );
}

export default function App() {
    return (
        <Router>
            <UIProvider>
                <AppRoutes />
            </UIProvider>
        </Router>
    );
}
