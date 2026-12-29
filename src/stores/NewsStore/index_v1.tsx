import { create } from "zustand";
import { localStorage } from "@functions/core/localStorage";
import { NewsNewsPostEntity } from "@blacket/types";

import { NewsStore } from "./newsStore.d";

// posts older than this never light up the sidebar
// so new accounts don't get flagged for the whole archive
const RECENT_NEWS_MS = 7 * 24 * 60 * 60 * 1000;

export const useNews = create<NewsStore>((set, get) => ({
    news: null,
    error: false,
    userId: null,
    readIds: localStorage.get("news:read") ?? [],

    resetNews: (userId) => set({ news: null, error: false, userId }),
    setNews: (news) => set({ news, error: false }),
    setError: (error) => set({ error }),

    setPost: (post) => set((state) => ({
        news: state.news && state.news.map((p) => p.id === post.id ? post : p)
    })),

    markRead: (postId) => {
        const { readIds } = get();
        if (readIds.includes(postId)) return;

        const next = [...readIds, postId];

        try {
            localStorage.set("news:read", next);
        } catch {
            // storage can be blocked (for idiots)
        }
        set({ readIds: next });
    }
}));

export const isRecentNewsPost = (post: NewsNewsPostEntity) => Date.now() - new Date(post.createdAt).getTime() < RECENT_NEWS_MS;

export const useHasUnreadNews = () => useNews((state) => !!state.news?.some((post) => isRecentNewsPost(post) && !state.readIds.includes(post.id)));
