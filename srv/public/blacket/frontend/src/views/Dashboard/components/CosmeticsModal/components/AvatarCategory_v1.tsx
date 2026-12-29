import { useState } from "react";
import { useLoading } from "@stores/LoadingStore/index";
import { useUser } from "@stores/UserStore/index";
import { useData } from "@stores/DataStore/index";
import { SearchBox, InventoryBlook } from "@components/index";
import ItemContainer from "@components/ItemContainer/index";
import { ASSETS } from "@constants/index";
import { api } from "@api/index";
import { useCosmeticUpload } from "../useCosmeticUpload";
import styles from "../cosmeticsModal.module.scss";

import { BlookObtainMethodEnum, PermissionTypeEnum, UserBlook } from "@blacket/types";

export default function AvatarCategory() {
    const { user, getUserAvatarPath } = useUser();

    const [search, setSearch] = useState<string>("");

    const setLoading = useLoading((s) => s.setLoading);
    const blooks = useData((s) => s.blooks);

    const openFileSelect = useCosmeticUpload(PermissionTypeEnum.CUSTOM_AVATAR, api.cosmetics.uploadAvatar);

    if (!user) return null;

    const onSelect = (blookId: number, shiny: boolean = false) => {
        setLoading(true);

        const id = user.blooks.find((blook) => blook.blookId === blookId && blook.shiny === shiny)?.id ?? 0;

        api.cosmetics.changeAvatar({ id })
            .then(() => setLoading(false))
            .catch(() => setLoading(false));
    };


    return (
        <>
            <SearchBox
                placeholder="Search for a blook..."
                onChange={(e) => setSearch(e.target.value)}
                containerProps={{
                    style: { padding: "unset", margin: "unset", width: "100%", marginBottom: "10px", boxShadow: "unset" }
                }}
            />

            <div className={styles.holder}>
                <div style={{ display: "flex", gap: 10, padding: 10 }}>
                    <div
                        className={styles.topBlook}
                        onClick={openFileSelect}
                    >
                        <img src={user.customAvatar ? getUserAvatarPath(user) : ASSETS.ICONS.UPLOAD_AVATAR} />
                    </div>

                    <InventoryBlook
                        blook={{ blookId: blooks.find((blook) => blook.name === "Default")?.id } as any}
                        onClick={() => onSelect(0)}
                        data-selectable={true}
                        className={styles.topBlook}
                    />
                </div>

                <ItemContainer
                    user={user}
                    onClick={(item) => {
                        const blook = item.item as UserBlook;

                        onSelect(blook.blookId, blook.shiny);
                    }}
                    options={{
                        showBlooks: true,
                        showItems: false,
                        showPacks: false,
                        showShiny: true,
                        showLocked: false,

                        searchQuery: search
                    }}
                    style={{ height: "calc(100% + 150px)" }}
                />
            </div>
        </>
    );
}
