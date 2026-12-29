import { endpoints } from "./endpoints";

import { auctions } from "./auctions";
import { auth } from "./auth";
import { b2 } from "./b2";
import { blooks } from "./blooks";
import { cosmetics } from "./cosmetics";
import { discord } from "./discord";
import { friends } from "./friends";
import { leaderboard } from "./leaderboard";
import { market } from "./market";
import { news } from "./news";
import { settings } from "./settings";

export { ApiError } from "./request";

export const api = {
    ...endpoints,

    auctions,
    auth,
    b2,
    blooks,
    cosmetics,
    discord,
    friends,
    leaderboard,
    market,
    news,
    settings
};
