import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useLoading } from "@stores/LoadingStore/index";
import { useModal } from "@stores/ModalStore";
import { useUser } from "@stores/UserStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useAuctionHouseStore } from "@stores/AuctionHouseStore/index";
import { useFriend } from "@stores/FriendStore/index";
import { api } from "@api/index";
import { Auction, Blook, ImageOrVideo, Username, Title, Button, Modal } from "@components/index";
import ItemContainer from "@components/ItemContainer/index";
import { LevelContainer, LookupUserModal, SectionHeader, StatContainer, CosmeticsModal, StatButton, FriendsContainer, MobileFriendsModal } from "./components";
import combineClasses from "@functions/core/combineClasses";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { ASSETS } from "@constants/index";
import styles from "./dashboard.module.scss";

import { AuctionsAuctionEntity, PrivateUser, PublicUser } from "@blacket/types";
import { CosmeticsModalCategory } from "./dashboard.d";

export default function Dashboard() {
    const setLoading = useLoading((s) => s.setLoading);
    const createModal = useModal((s) => s.createModal);
    const { user, getUserAvatarPath, getUserBannerPath, isAvatarBig, isLowPerformance } = useUser();
    const addCachedUserWithData = useCachedUser((s) => s.addCachedUserWithData);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const setSearch = useAuctionHouseStore((s) => s.setSearch);
    const isFriendsWith = useFriend((s) => s.isFriendsWith);
    const isRequesting = useFriend((s) => s.isRequesting);
    const isRequestedBy = useFriend((s) => s.isRequestedBy);
    const isBlocking = useFriend((s) => s.isBlocking);

    const [searchParams] = useSearchParams();

    const navigate = useNavigate();

    // null means "viewing yourself", derived so it stays in sync with the live user without an extra render
    const [viewedUser, setViewedUser] = useState<PublicUser | null>(null);
    const viewingUser: PublicUser | PrivateUser = viewedUser ?? user;
    const setViewingUser = (u: PublicUser | PrivateUser) => setViewedUser(u.id === user.id ? null : u as PublicUser);
    const [viewingUserAuctions, setViewingUserAuctions] = useState<AuctionsAuctionEntity[]>([]);
    const [inventoryLoaded, setInventoryLoaded] = useState<boolean>(isLowPerformance() ? false : true);

    const viewUser = (username: string) => new Promise<void>((resolve, reject) => {
        const cachedUser = useCachedUser.getState().getCachedUser(username);

        if (cachedUser) {
            if (cachedUser.id !== user.id) {
                setViewingUser(cachedUser);

                navigate(`/dashboard?name=${cachedUser.username}`);
            } else {
                setViewingUser(user);

                navigate("/dashboard");
            }

            resolve();
        } else api.users.getUser(username)
            .then((res) => {
                if (res.id !== user.id) {
                    setViewingUser(res);

                    addCachedUserWithData(res);

                    navigate(`/dashboard?name=${res.username}`);
                } else {
                    setViewingUser(user);

                    navigate("/dashboard");
                }

                resolve();
            })
            .catch((err) => reject(err));
    });

    // what every friend button does around its request
    const runFriendAction = (action: (userId: string) => Promise<unknown>) => () => {
        setLoading(true);

        action(viewingUser.id)
            .catch((err) => createModal(<Modal.ErrorModal>{getErrorMessage(err)}</Modal.ErrorModal>))
            .finally(() => setLoading(false));
    };

    // viewing user
    useEffect(() => {
        if (!searchParams.get("name")) return;

        setLoading(true);

        viewUser(searchParams.get("name")!)
            .catch(() => {
                setViewingUser(user);

                navigate("/dashboard");
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (isLowPerformance()) setInventoryLoaded(false);

        if (!viewingUser) return;
        if (searchParams.get("name") && viewingUser.id === user.id) return;

        api.auctions.getAuctions({ seller: viewingUser.id })
            .then(setViewingUserAuctions)
            .catch(() => setViewingUserAuctions([]));
    }, [viewingUser.id]);

    const claimableDate = new Date();
    claimableDate.setUTCHours(0, 0, 0, 0);

    const isMobile = window.innerWidth <= 768;

    return (
        <div className={styles.parentHolder}>
            <div className={combineClasses([styles.section, styles.userSection])}>
                <div className={styles.userTopProfile}>
                    <div className={styles.userBannerBlook}>
                        <div
                            className={styles.userAvatarContainer}
                            data-hoverable={viewingUser.id === user.id}
                        >
                            <Blook
                                className={styles.userAvatar}
                                src={getUserAvatarPath(viewingUser)}
                                alt="User Avatar"
                                draggable={false}
                                custom={viewingUser.customAvatar ? true : false}
                                shiny={viewingUser.avatar?.shiny}
                                big={isAvatarBig(viewingUser)}
                                onClick={() => {
                                    if (viewingUser.id === user.id) createModal(<CosmeticsModal category={CosmeticsModalCategory.AVATAR} />);
                                }}
                            />
                        </div>
                        <div className={styles.bannerLevel}>
                            <div
                                className={styles.userBanner}
                                data-hoverable={viewingUser.id === user.id}
                                onClick={() => {
                                    if (viewingUser.id === user.id) createModal(<CosmeticsModal category={CosmeticsModalCategory.BANNER} />);
                                }}
                            >
                                <img
                                    src={getUserBannerPath(viewingUser)}
                                    alt="User Banner"
                                    draggable={false}
                                />
                                <div className={styles.userInfoContainer}>
                                    <div className={styles.usernameAndTitleContainer}>
                                        <Username className={styles.username} user={viewingUser} />
                                        <Title title={viewingUser.titleId} className={styles.title} />
                                    </div>
                                </div>
                            </div>

                            <LevelContainer experience={viewingUser.experience} />
                        </div>
                    </div>

                    <div className={styles.statButtonContainer}>
                        <StatButton
                            icon="fas fa-user-plus"
                            onClick={() => createModal(<LookupUserModal onClick={viewUser} />)}
                        >
                            Lookup User
                        </StatButton>

                        {isMobile && <StatButton
                            icon="fas fa-people"
                            onClick={() => createModal(<MobileFriendsModal onFriendClick={(friend) => viewUser(friend.username)} />)}
                        >
                            Friends
                        </StatButton>}

                        {/* TODO: add daily rewards functoinality */}
                        {viewingUser.id === user.id && new Date(user.lastClaimed) < claimableDate && <StatButton icon="fas fa-star">Daily Rewards</StatButton>}

                        <StatButton icon="fas fa-cart-shopping" onClick={() => {
                            navigate("/store");
                        }}>Store</StatButton>

                        {viewingUser.id !== user.id && <>
                            {
                                !isFriendsWith(viewingUser.id) && !isRequesting(viewingUser.id) && !isRequestedBy(viewingUser.id) && !isBlocking(viewingUser.id)
                                && <StatButton icon="fas fa-user-plus" onClick={runFriendAction(api.friends.addFriend)}>Add Friend</StatButton>
                            }

                            {
                                isFriendsWith(viewingUser.id)
                                && <StatButton icon="fas fa-user-xmark" onClick={runFriendAction(api.friends.removeFriend)}>Remove Friend</StatButton>
                            }

                            {
                                isRequesting(viewingUser.id) && <StatButton icon="fas fa-user-xmark" onClick={runFriendAction(api.friends.revokeRequest)}>Revoke Request</StatButton>}

                            {
                                isRequestedBy(viewingUser.id) && <>
                                    <StatButton icon="fas fa-user-plus" onClick={runFriendAction(api.friends.addFriend)}>Accept Request</StatButton>

                                    <StatButton icon="fas fa-user-xmark" onClick={runFriendAction(api.friends.declineRequest)}>Decline Request</StatButton>
                                </>}

                            {
                                !isBlocking(viewingUser.id) ? <StatButton icon="fas fa-ban" onClick={runFriendAction(api.friends.blockUser)}>Block User</StatButton>
                                    : <StatButton icon="fas fa-handshake" onClick={runFriendAction(api.friends.unblockUser)}>Unblock User</StatButton>
                            }
                        </>}

                        {viewingUser.id !== user.id && <StatButton icon="fas fa-reply" onClick={() => {
                            setViewingUser(user);

                            navigate("/dashboard");
                        }}>Go Back</StatButton>}
                    </div>

                    <div className={styles.userBadges}>
                        {[...viewingUser.badges].sort((a, b) => a.priority - b.priority).map((badge) => badge.imageId && <div className={styles.badgeContainer} key={badge.id}>
                            <ImageOrVideo src={resourceIdToPath(badge.imageId)} alt={badge.name} />
                        </div>)}
                    </div>

                    {viewingUser.discord && <div className={styles.discordContainer}>
                        <div className={styles.discordAvatarContainer}>
                            <img
                                src={`https://cdn.discordapp.com/avatars/${viewingUser.discord.discordId}/${viewingUser.discord.avatar}.webp`}
                                onError={(e) => e.currentTarget.src = "https://cdn.discordapp.com/embed/avatars/0.png"}
                                draggable={false}
                            />
                            <i className="fab fa-discord" />
                        </div>
                        <span>{viewingUser.discord.username}</span>
                    </div>}
                </div>

            </div>

            <div className={combineClasses([styles.section, styles.statsSection])}>
                <div className={styles.statsContainer} style={{
                    background: "unset",
                    boxShadow: "unset"
                }}>
                    <div className={styles.statsContainerHolder}>
                        <StatContainer title="User ID" icon={ASSETS.ICONS.DASHBOARD.USER_ID} value={viewingUser.id} />
                        {/*
                            TODO: display clan
                            {viewingUser.guild && <StatContainer title="Clan" icon={ASSETS.ICONS.DASHBOARD.GUILD} value={viewingUser.guild ? viewingUser.guild : "None"} />}
                        */}
                        <StatContainer title="Total Blooks" icon={ASSETS.ICONS.DASHBOARD.BLOOKS_UNLOCKED} value={`${viewingUser.blooks.length.toLocaleString()}`} />
                        <StatContainer title="Tokens" icon={ASSETS.ICONS.TOKEN} value={viewingUser.tokens.toLocaleString()} />
                        <StatContainer title="Diamonds" icon={ASSETS.ICONS.DIAMOND} value={viewingUser.diamonds.toLocaleString()} />
                        <StatContainer title="Crystals" icon={ASSETS.ICONS.CRYSTAL} value={viewingUser.crystals.toLocaleString()} />
                        <StatContainer title="Packs Opened" icon={ASSETS.ICONS.DASHBOARD.PACKS_OPENED} value={viewingUser.statistics.packsOpened.toLocaleString()} />
                        <StatContainer title="Messages Sent" icon={ASSETS.ICONS.DASHBOARD.MESSAGES_SENT} value={viewingUser.statistics.messagesSent.toLocaleString()} />
                    </div>
                </div>
            </div>

            <div className={combineClasses([styles.section, styles.friendsSection])}>
                <FriendsContainer
                    onFriendClick={async (friend) => {
                        viewUser(friend.username).catch(() => { });
                    }}
                />
            </div>

            <div className={combineClasses([styles.section, styles.auctionSection])}>
                <SectionHeader>Auctions</SectionHeader>

                <div className={styles.statsContainer}>
                    <div className={styles.userAuctions}>
                        {viewingUserAuctions.length > 0 ? viewingUserAuctions.map((auction) => <Auction key={auction.id} auction={auction} useVhStyles={true} onClick={() => {
                            setSearch({ seller: viewingUser.username });

                            navigate("/auction-house");
                        }} />) : <div className={styles.noAuctions}>
                            <img src={ASSETS.ERROR404} />
                            No auctions found.
                        </div>}
                    </div>
                </div>
            </div>

            <div className={combineClasses([styles.section, styles.inventorySection])}>
                <SectionHeader>Inventory</SectionHeader>

                <div className={styles.statsContainer}>
                    <div className={styles.inventoryItemsContainer}>
                        {inventoryLoaded && <ItemContainer
                            user={viewingUser}
                            options={{
                                showBlooks: true,
                                showShiny: true,
                                showLocked: false,
                                showPacks: false,
                                showItems: true
                            }}
                            className={styles.inventoryItems}
                            onClick={() => {
                                navigate(`/inventory?name=${viewingUser.username}`);
                            }}
                        />}
                        {!inventoryLoaded && <Button.GenericButton onClick={() => setInventoryLoaded(true)}>
                            Load Inventory
                        </Button.GenericButton>}
                    </div>
                </div>
            </div>
        </div>
    );
}
