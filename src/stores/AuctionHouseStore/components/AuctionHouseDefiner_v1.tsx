import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuctionHouseStore } from "@stores/AuctionHouseStore/index";
import { useSocket } from "@stores/SocketStore/index";
import { useUserStore } from "@stores/UserStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useData } from "@stores/DataStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { useToast } from "@stores/ToastStore/index";
import { getAuctionName } from "@functions/blacket/getAuctionName";

import { AuctionTypeEnum, SocketAuctionBidEntity, SocketAuctionExpireEntity, SocketMessageType, UserBlook, UserItem } from "@blacket/types";

export default function AuctionHouseDefiner() {
    const connected = useSocket((s) => s.connected);
    const socket = useSocket((s) => s.socket);
    const userId = useUserStore((s) => s.user?.id);
    const navigate = useNavigate();

    useEffect(() => {
        if (!connected || !userId || !socket) return;

        const { setAuctions } = useAuctionHouseStore.getState();
        const { createToast } = useToast.getState();
        const { addCachedUser } = useCachedUser.getState();

        const getUser = () => useUserStore.getState().user;
        const setUser = useUserStore.getState().setUser;
        const resourceIdToPath = (id: number) => useResource.getState().resourceIdToPath(id);

        const findEntity = (data: { blook?: { blookId?: number; } | null; item?: { itemId?: number; } | null; }) => {
            const { getBlookById, getItemById } = useData.getState();

            return {
                blook: data.blook?.blookId ? getBlookById(data.blook.blookId) : null,
                item: data.item ? getItemById(data.item.itemId) : null
            };
        };

        const describe = (data: SocketAuctionExpireEntity | SocketAuctionBidEntity) => {
            const { blook, item } = findEntity(data);

            return {
                name: getAuctionName(data, blook, item),
                icon: resourceIdToPath(data.type === AuctionTypeEnum.BLOOK ? blook!.imageId : item!.imageId)
            };
        };

        const onAuctionExpire = async (data: SocketAuctionExpireEntity) => {
            const user = getUser();
            if (!user) return;

            if (
                !data.buyItNow &&
                ((data.sellerId === user.id && !data.buyerId) ||
                    (data.buyerId === user.id && data.sellerId !== user.id))
            ) {
                switch (data.type) {
                    case AuctionTypeEnum.BLOOK:
                        if (!data?.blook?.id) return;
                        setUser({ ...user, blooks: [...user.blooks, data.blook as UserBlook] });
                        break;
                    case AuctionTypeEnum.ITEM:
                        if (!data.item) return;
                        setUser({ ...user, items: [...user.items, data.item as UserItem] });
                        break;
                }
            }

            const { name, icon } = describe(data);

            if (data.sellerId !== user.id && data.buyerId === user.id && !data.buyItNow) {
                createToast({
                    header: "Auction Won",
                    body: `You won a(n) ${name} for ${data.price} diamond(s).`,
                    icon
                });
            }

            if (data.sellerId === user.id && data.buyerId !== null) {
                const buyer = await addCachedUser(data.buyerId!);
                createToast({
                    header: "Auction Sold",
                    body: `${buyer.username} ${data.buyItNow ? "bought" : "won"} your ${name} for ${data.price} diamond(s).`,
                    icon
                });

                // re-read after the await so a balance change in the meantime isn't overwritten
                const latest = getUser();
                if (latest) setUser({ ...latest, diamonds: latest.diamonds + data.price });
            }

            setAuctions((prev) => prev.filter((auction) => auction.id !== data.id));
        };

        const onAuctionBid = async (data: SocketAuctionBidEntity) => {
            const user = getUser();
            if (!user) return;

            const cachedUser = data.bidderId !== user.id ? await addCachedUser(data.bidderId) : user;
            const { name, icon } = describe(data);

            if (data.sellerId === user.id) {
                createToast({
                    header: "Auction Bid",
                    body: `${cachedUser.username} bid ${data.amount} diamond(s) on your ${name}.`,
                    icon,
                    onClick: () => navigate(`/auction-house?id=${data.auctionId}`)
                });
            }

            if (data.bidderId !== user.id && data.bidders.includes(user.id)) {
                createToast({
                    header: "Auction Outbid",
                    body: `${cachedUser.username} outbid you by ${data.amount} diamond(s).`,
                    icon,
                    onClick: () => navigate(`/auction-house?id=${data.auctionId}`)
                });
            }

            setAuctions((prev) =>
                prev.map((auction) =>
                    auction.id === data.auctionId
                        ? {
                            ...auction,
                            bids: [
                                {
                                    id: data.id,
                                    amount: data.amount,
                                    user: cachedUser,
                                    userId: cachedUser.id,
                                    auctionId: auction.id,
                                    createdAt: new Date(),
                                    updatedAt: new Date()
                                },
                                ...auction.bids
                            ]
                        }
                        : auction
                )
            );
        };

        socket.on(SocketMessageType.AUCTIONS_EXPIRE, onAuctionExpire);
        socket.on(SocketMessageType.AUCTIONS_BID, onAuctionBid);

        return () => {
            socket.off(SocketMessageType.AUCTIONS_EXPIRE, onAuctionExpire);
            socket.off(SocketMessageType.AUCTIONS_BID, onAuctionBid);
        };
    }, [connected, userId, socket]);

    return null;
}
