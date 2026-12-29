import { useLeaderboard } from "@stores/LeaderboardStore/index";
import { endpoints } from "./endpoints";
import { withEffects } from "./effects";

export const leaderboard = withEffects(endpoints.leaderboard, {
    getLeaderboard: { success: (leaderboard) => useLeaderboard.getState().setLeaderboard(leaderboard) }
});
