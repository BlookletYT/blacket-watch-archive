import { CSSProperties, memo } from "react";
import { useResource } from "@stores/ResourceStore/index";
import { useData } from "@stores/DataStore/index";
import Blook from "../../../Blook/index";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import stylesNormal from "./inventoryItem.module.scss";
import stylesVh from "./inventoryItemVh.module.scss";

import { InventoryItemProps } from "./inventoryItem.d";

export default memo(function InventoryItem({ blook, item, shiny = false, locked = false, amount = 0, selectable = true, useVhStyles = false, ...props }: InventoryItemProps) {
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const getBlookById = useData((s) => s.getBlookById);
    const getItemById = useData((s) => s.getItemById);
    const getRarityById = useData((s) => s.getRarityById);

    if (!blook && !item) return null;

    const data = blook ? getBlookById(blook.blookId) : getItemById(item?.itemId);
    if (!data) return null;

    const rarity = getRarityById(data.rarityId);
    if (!rarity) return null;

    const styles = useVhStyles ? stylesVh : stylesNormal;

    return (
        <div
            data-locked={locked}
            data-selectable={selectable}
            className={styles.blook}
            data-square={!!item}
            {...props}
        >
            <Blook
                className={
                    item ? styles.itemImage : styles.blookImage
                }
                src={resourceIdToPath(data.imageId)}
                alt={data.name}
                data-locked={locked}
                draggable={false}
                shiny={shiny}
                objectFit={"contain"}
                allowPushing={!!item}
            />

            {!item ?
                (!locked && amount > 0 && <div
                    className={styles.blookQuantity}
                    style={{
                        backgroundColor: rarity.color
                    }}
                >
                    {rarity.imageId && (rarity.color === "rainbow" ? <div
                        className={combineClasses(["rainbowOverlay", styles.blookQuantityImage])}
                        style={{ "--mask-image": `url(${resourceIdToPath(rarity.imageId)})` } as CSSProperties}
                    /> : <img
                        src={resourceIdToPath(rarity.imageId)}
                        className={styles.blookQuantityImage}
                    />)}

                    <div className={styles.blookQuantityText}>{amount >= 99 ? "99+" : amount.toLocaleString()}</div>
                </div>
                ) : <div
                    className={styles.itemQuantity}
                >
                    x{amount.toLocaleString()}
                </div>
            }

            {item && <div className={styles.itemBackground}>
                <div
                    className={styles.itemBackgroundOverlay}
                    style={{
                        background:
                            rarity.color === "rainbow"
                                ? "linear-gradient(140deg, red, orange, yellow, green, blue, indigo, violet)"
                                : rarity.color,
                        maskImage: `url(${ASSETS.ICONS.RARITY_BACKGROUND})`,
                        WebkitMaskImage: `url(${ASSETS.ICONS.RARITY_BACKGROUND})`
                    }}
                />
            </div>}

            {locked && <i className={combineClasses([styles.blookLock, "fas fa-lock"])} />}
        </div>
    );
});
