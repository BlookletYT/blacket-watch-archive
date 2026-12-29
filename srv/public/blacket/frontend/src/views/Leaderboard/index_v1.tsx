import { useEffect } from "react";
import { useLoading } from "@stores/LoadingStore/index";
import { useModal } from "@stores/ModalStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useLeaderboard as useLeaderboardStore } from "@stores/LeaderboardStore/index";
import { api, ApiError } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { MiniNavbar, Modal } from "@components/index";
import { BigPlacement, LittlePlacement } from "./components";
import styles from "./leaderboard.module.scss";

import { PlacementType } from "./leaderboard.d";

export default function Leaderboard() {
    const setLoading = useLoading((s) => s.setLoading);
    const createModal = useModal((s) => s.createModal);
    const addCachedUser = useCachedUser((s) => s.addCachedUser);
    const getCachedUser = useCachedUser((s) => s.getCachedUser);

    const leaderboard = useLeaderboardStore((s) => s.leaderboard);
    const sortBy = useLeaderboardStore((s) => s.sortBy);
    const setSortBy = useLeaderboardStore((s) => s.setSortBy);

    useEffect(() => {
        const addUsers = async () => {
            if (!leaderboard) return;

            await Promise.all([
                ...leaderboard.diamonds.map(
                    async (u) => await addCachedUser(u)
                ),
                ...leaderboard.experience.map(
                    async (u) => await addCachedUser(u)
                )
            ]);
        };

        if (leaderboard) addUsers();
        else {
            setLoading("Loading leaderboard");
            api.leaderboard.getLeaderboard()
                .catch((err: ApiError) =>
                    createModal(
                        <Modal.ErrorModal onClick={() => history.back()}>
                            {getErrorMessage(err)}
                        </Modal.ErrorModal>
                    )
                )
                .finally(() => setLoading(false));
        }
    }, [leaderboard]);

    const standings =
        leaderboard?.[
            sortBy == PlacementType.DIAMONDS ? "diamonds" : "experience"
        ];

    if (leaderboard)
        return (
            <div className={styles.otherStandings}>
                <div className={styles.podiumSection}>
                    <MiniNavbar
                        items={[
                            {
                                text: "Diamonds",
                                icon: "fas fa-gem",
                                active: sortBy === PlacementType.DIAMONDS,
                                onClick: () =>
                                    setSortBy(PlacementType.DIAMONDS)
                            },
                            {
                                text: "Experience",
                                icon: "fas fa-star",
                                active: sortBy === PlacementType.EXPERIENCE,
                                onClick: () =>
                                    setSortBy(PlacementType.EXPERIENCE)
                            }
                        ]}
                    />

                    <div className={styles.podiumViewport}>
                        <div className={styles.podium} role="group">
                            {standings?.slice(0, 3).map((id, idx) => {
                                const user = getCachedUser(id);

                                return (
                                    user && (
                                        <BigPlacement
                                            key={id}
                                            type={sortBy}
                                            placement={(idx + 1) as 1 | 2 | 3}
                                            user={user}
                                        />
                                    )
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className={styles.otherTopThreeStandings}>
                    {standings?.slice(3).map((id, idx) => {
                        const user = getCachedUser(id);

                        return (
                            user && (
                                <LittlePlacement
                                    key={id}
                                    type={sortBy}
                                    placement={idx + 4}
                                    user={user}
                                />
                            )
                        );
                    })}
                </div>
            </div>
        );
}
