import { useCallback, useRef } from "react";
import { InventoryItem } from "../components";

import { BlookObtainMethodEnum, UserBlook } from "@blacket/types";
import { FlatCell, SelectedTypeEnum, TileRendererProps } from "../itemContainer.d";

export function useTileRenderer({ mergedOptions, userId, onClick }: TileRendererProps) {
    const onClickRef = useRef(onClick);
    onClickRef.current = onClick;

    const cellsRef = useRef(new Map<string, FlatCell>());
    const handlersRef = useRef(new Map<string, () => void>());

    const placeholdersRef = useRef(new WeakMap<FlatCell, UserBlook>());

    const getHandler = (cell: FlatCell) => {
        cellsRef.current.set(cell.key, cell);

        let handler = handlersRef.current.get(cell.key);
        if (!handler) {
            handler = () => {
                const current = cellsRef.current.get(cell.key);
                if (!current || !onClickRef.current || current.amount <= 0) return;

                if (current.userItem) onClickRef.current({ type: SelectedTypeEnum.ITEM, item: current.userItem });
                else if (current.userBlook) onClickRef.current({ type: SelectedTypeEnum.BLOOK, item: current.userBlook });
            };

            handlersRef.current.set(cell.key, handler);
        }

        return handler;
    };

    const getPlaceholder = (cell: FlatCell) => {
        let placeholder = placeholdersRef.current.get(cell);
        if (!placeholder) {
            placeholder = {
                id: 0,
                userId,
                blookId: cell.blook!.id,
                shiny: cell.shiny,
                serial: 0,
                obtainedBy: BlookObtainMethodEnum.UNKNOWN,
                initialObtainerId: userId,
                sold: false,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            placeholdersRef.current.set(cell, placeholder);
        }

        return placeholder;
    };

    return useCallback((cell: FlatCell) => {
        const hasData = cell.userItem || cell.userBlook || cell.item || cell.blook;
        if (!hasData) return null;

        const blookToRender = cell.locked && cell.blook && !cell.userBlook ? getPlaceholder(cell) : cell.userBlook;

        return <InventoryItem
            key={cell.key}
            blook={blookToRender}
            item={cell.userItem}
            shiny={cell.shiny}
            locked={cell.locked}
            amount={cell.amount}
            useVhStyles={mergedOptions.useVhStyles}
            onClick={getHandler(cell)}
        />;
    }, [mergedOptions.useVhStyles, userId]);
}
