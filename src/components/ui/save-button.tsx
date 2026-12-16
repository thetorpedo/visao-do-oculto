import { Bookmark } from "lucide-react";
import { memo, useEffect, useState } from "react";
import { useFavoritos } from "@/context/favoritos-context";
import { Categoria } from "@/context/data-context";
import SaveModal from "./save-modal";

interface BotaoFavoritarProps {
  itemId: string;
  categoria: Categoria;
}

const SaveButton = memo(function SaveButton({ itemId, categoria }: BotaoFavoritarProps) {
  const { isFavoritado } = useFavoritos();
  const [modal_aberto, setModalAberto] = useState(false);

  const favoritado = isFavoritado(itemId, categoria);

  useEffect(() => {
    if (!modal_aberto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalAberto(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modal_aberto]);

  return (
    <>
      <button
        onClick={() => setModalAberto(true)}
        className="flex items-center justify-center p-1.5 transition-colors hover:bg-gray-200 cursor-pointer rounded"
        title={favoritado ? "Editar Favorito" : "Adicionar aos Favoritos"}
      >
        <Bookmark
          className={`size-5 transition-all ${favoritado ? "fill-gray-900 text-gray-900 dark:fill-emerald-400 dark:text-emerald-400" : "text-gray-500 hover:text-gray-900"
            }`}
        />
      </button>

      {modal_aberto && (
        <SaveModal
          itemId={itemId}
          categoria={categoria}
          onClose={() => setModalAberto(false)}
        />
      )}
    </>
  );
});

export default SaveButton;