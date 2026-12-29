import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useUser } from "@stores/UserStore/index";
import { ImageOrVideo } from "@components/index";
import { ASSETS } from "@constants/index";
import styles from "../market.module.scss";

import { ItemProps } from "../market.d";
import { ItemShopItemTypeEnum } from "@blacket/types";

export default function Item({ itemShop, onClick }: ItemProps) {
    const getItemById = useData((s) => s.getItemById);
    const getBlookById = useData((s) => s.getBlookById);
    const getBannerById = useData((s) => s.getBannerById);
    const getTitleById = useData((s) => s.getTitleById);
    const getFontById = useData((s) => s.getFontById);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const { user } = useUser();

    if (!user) return null;

    let normalItem;
    let textItem;

    switch (itemShop.type) {
        case ItemShopItemTypeEnum.ITEM:
            normalItem = getItemById(itemShop.itemId);
            break;
        case ItemShopItemTypeEnum.BLOOK:
            normalItem = getBlookById(itemShop.blookId);
            break;
        case ItemShopItemTypeEnum.BANNER:
            normalItem = getBannerById(itemShop.bannerId);
            break;
        case ItemShopItemTypeEnum.TITLE:
            textItem = getTitleById(itemShop.titleId);
            break;
        case ItemShopItemTypeEnum.FONT:
            textItem = getFontById(itemShop.fontId);
            break;
    }

    if (!normalItem && !textItem) return null;

    const ITEM_NAME = normalItem?.name || textItem?.name;

    return (
        <div
            className={styles.itemContainer}
            onClick={onClick}
        >
            <div className={styles.itemName}>
                {itemShop.type === ItemShopItemTypeEnum.TITLE
                    ? "Title"
                    : itemShop.type === ItemShopItemTypeEnum.FONT
                        ? "Font"
                        : ITEM_NAME
                }
            </div>

            {normalItem
                ? <ImageOrVideo className={styles.itemImage} src={resourceIdToPath(normalItem.imageId)} />
                : <div
                    className={styles.itemText}
                    style={{ fontFamily: itemShop.type === ItemShopItemTypeEnum.FONT ? ITEM_NAME : undefined }}
                >
                    {ITEM_NAME}
                </div>
            }

            <div className={styles.bottomLeftText}>
                <img src={ASSETS.ICONS.TOKEN} alt="Token Icon" />
                {itemShop.price.toLocaleString()}
            </div>
        </div>
    );
}
