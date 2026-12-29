import { ReactNode, useEffect, useState } from "react";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useUser } from "@stores/UserStore/index";
import { api } from "@api/index";
import { hydrateSession } from "@api/auth";
import { localStorage } from "@functions/core/localStorage";
import Loading from "../../../views/Loading";
import styles from "@stores/DataStore/dataStore.module.scss";

export default function DataLoader({ children }: { children: ReactNode; }) {
    const { setUser } = useUser();
    const setResources = useResource((s) => s.setResources);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const setBadges = useData((s) => s.setBadges);
    const setBanners = useData((s) => s.setBanners);
    const setBlooks = useData((s) => s.setBlooks);
    const setEmojis = useData((s) => s.setEmojis);
    const setFonts = useData((s) => s.setFonts);
    const setItems = useData((s) => s.setItems);
    const setItemShop = useData((s) => s.setItemShop);
    const setPacks = useData((s) => s.setPacks);
    const setRarities = useData((s) => s.setRarities);
    const setTitles = useData((s) => s.setTitles);
    const setProducts = useData((s) => s.setProducts);
    const setSubscriptions = useData((s) => s.setSubscriptions);
    const setSpinnyWheels = useData((s) => s.setSpinnyWheels);

    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<any>(null);
    const [completed, setCompleted] = useState<number>(0);
    const [resourcesLoaded, setResourcesLoaded] = useState<boolean>(false);

    const endpoints = [
        ["badges", setBadges],
        ["banners", setBanners],
        ["blooks", setBlooks],
        ["emojis", setEmojis],
        ["items", setItems],
        ["item-shop", setItemShop],
        ["packs", setPacks],
        ["rarities", setRarities],
        ["titles", setTitles],
        ["products", setProducts],
        ["subscriptions", setSubscriptions],
        ["spinny-wheels", setSpinnyWheels]
    ] as const;

    const max = 1 + endpoints.length + (localStorage.get("token") ? 2 : 1);

    const CACHE_VERSION = 2;

    const loadData = async (key: string, setter: (data: any) => void) => {
        const cachedData: any = localStorage.get(`data-cache:v${CACHE_VERSION}:${key}`);
        let highestUpdatedAt: Date | null = null;
        if (cachedData) {
            try {
                setter(cachedData);
                setCompleted((c) => c + 1);

                highestUpdatedAt = cachedData.reduce((max: Date, item: any) => {
                    const itemDate = new Date(item.updatedAt);
                    return max && max > itemDate ? max : itemDate;
                }, new Date(0));
            } catch (e) {
                setError(e);
                setCompleted((c) => c - 1);
            }
        } else highestUpdatedAt = null;

        const request = api.data.getCachedData(key, { updatedAt: highestUpdatedAt?.toISOString() })
            .then((fresh) => {
                if (fresh.length === 0 && highestUpdatedAt) return;

                let data = fresh;

                if (cachedData && highestUpdatedAt && [...cachedData, ...fresh].every((item: any) => item?.id !== undefined)) {
                    const merged = new Map<unknown, any>(cachedData.map((item: any) => [item.id, item]));
                    for (const item of fresh) merged.set(item.id, item);

                    data = [...merged.values()];
                }

                setter(data);
                localStorage.set(`data-cache:v${CACHE_VERSION}:${key}`, data);

                // a cached endpoint was already counted above, counting it again ends loading before the user is fetched
                if (!cachedData) setCompleted((c) => c + 1);
            });

        if (cachedData) request.catch(setError);
        else await request;
    };

    useEffect(() => {
        loadData("resources", setResources)
            .then(() => setResourcesLoaded(true))
            .catch(setError);
    }, []);

    useEffect(() => {
        // everything else depends on resources
        if (!resourcesLoaded || completed >= max) return;

        Promise.all(endpoints.map(([key, setter]) => loadData(key, setter).catch(setError)));

        api.data.getCachedData("fonts")
            .then(async (fonts) => {
                await Promise.all(fonts.map((font) => {
                    const fontFace = new FontFace(font.name, `url("${resourceIdToPath(font.resourceId)}")`);
                    document.fonts.add(fontFace);

                    return fontFace.load();
                }));

                setFonts(fonts);
            });

        if (localStorage.get("token")) {
            // the user and their friends count as two steps of the progress bar
            hydrateSession()
                .then(() => setCompleted((c) => c + 2))
                .catch(() => {
                    localStorage.remove("token");
                    setLoading(false);
                });
        } else {
            setUser(null);
            setCompleted((c) => c + 1);
        }
    }, [resourcesLoaded]);

    useEffect(() => {
        if (completed >= max) setLoading(false);
    }, [completed]);

    if (loading) return <Loading error={error}>
        <div className={styles.progressBarContainer}>
            <div className={styles.progressBar}>
                <div className={styles.progress} style={{
                    width: (100 / max) * completed + "%",
                    backgroundColor: error ? "red" : ""
                }} />
            </div>
        </div>

        {error ? <div className={styles.error}>
            Failed to load data.
            <div className={styles.subError}>
                {error.data?.message ?? error.message} Please report this issue to a developer.
            </div>
        </div> : ""}
    </Loading>;
    else return children;
}
