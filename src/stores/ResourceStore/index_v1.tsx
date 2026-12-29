import { create } from "zustand";

import { Resource } from "@blacket/types";
import { ResourceStore } from "./resourceStore.d";

const createResourceHelpers = (resources: Resource[]) => {
    const byId = new Map(resources.map((r) => [r.id, r]));

    return {
        getResourceById: (id: number) => byId.get(id),

        resourceIdToPath: (id: number | null | undefined) => {
            if (!id) return window.errorImage;

            const resource = byId.get(id);

            return resource ? resource.path.replace("{cdn}", window.constructCDNUrl("")) : window.errorImage;
        }
    };
};

export const useResource = create<ResourceStore>((set) => ({
    resources: [],
    ...createResourceHelpers([]),

    setResources: (resources) => set({ resources, ...createResourceHelpers(resources) })
}));
