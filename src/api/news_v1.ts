import { useNews } from "@stores/NewsStore/index";
import { endpoints } from "./endpoints";

let inFlight: Promise<void> | null = null;

export const news = {
    ...endpoints.news,

    getNews: (userId: string): Promise<void> => {
        const { userId: currentUserId, news, resetNews, setNews, setError } = useNews.getState();
        const sameUser = currentUserId === userId;

        if (sameUser && inFlight) return inFlight;
        if (sameUser && news) return Promise.resolve();

        if (!sameUser) resetNews(userId);

        const request = endpoints.news.getNews()
            .then((posts) => {
                if (useNews.getState().userId === userId) setNews(posts);
            })
            .catch(() => {
                const state = useNews.getState();
                if (state.userId === userId && !state.news) setError(true);
            })
            .finally(() => {
                if (inFlight === request) inFlight = null;
            });

        inFlight = request;

        return request;
    }
};
