import { useState } from "react";
import { useLoading } from "@stores/LoadingStore/index";
import { useUser } from "@stores/UserStore/index";
import { useData } from "@stores/DataStore/index";
import { SearchBox } from "@components/index";
import { ASSETS } from "@constants/index";
import { Banner } from ".";
import { api } from "@api/index";
import { useCosmeticUpload } from "../useCosmeticUpload";
import styles from "../cosmeticsModal.module.scss";

import { PermissionTypeEnum } from "@blacket/types";

export default function BannerCategory() {
    const { user, getUserBannerPath } = useUser();

    const [search, setSearch] = useState<string>("");

    const setLoading = useLoading((s) => s.setLoading);
    const banners = useData((s) => s.banners);
    const getBannerById = useData((s) => s.getBannerById);

    const openFileSelect = useCosmeticUpload(PermissionTypeEnum.CUSTOM_BANNER, api.cosmetics.uploadBanner);

    if (!user) return null;

    const onSelect = (id: number) => {
        setLoading(true);

        api.cosmetics.changeBanner({ bannerId: id })
            .then(() => setLoading(false))
            .catch(() => setLoading(false));
    };



    return (
        <>
            <SearchBox
                placeholder="Search for a banner..."
                onChange={(e) => setSearch(e.target.value)}
                containerProps={{
                    style: { padding: "unset", margin: "unset", width: "100%", marginBottom: "10px", boxShadow: "unset" }
                }}
            />

            <div className={styles.holder} data-column={true}>
                <div className={styles.bannerContainer} onClick={openFileSelect}>
                    <img className={styles.bannerImage} src={user.customBanner ? getUserBannerPath(user) : ASSETS.ICONS.UPLOAD_BANNER} />
                    <div className={styles.bannerName}>Upload Banner</div>
                </div>

                <Banner banner={getBannerById(1)!} onClick={() => onSelect(1)} />

                {banners
                    .filter((banner) => banner.name.toLowerCase().includes(search.toLowerCase()))
                    .sort((a, b) => a.priority - b.priority)
                    .map((banner) => (user.banners as number[]).includes(banner.id) && <Banner key={banner.id} banner={banner} onClick={() => onSelect(banner.id)} />)
                }
            </div>
        </>
    );
}
