import { useEffect, useLayoutEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useUserStore } from "@stores/UserStore/index";
import { useNews } from "@stores/NewsStore/index";
import { api } from "@api/index";
import { Article, FeaturedPost, Post } from "./components";
import styles from "./news.module.scss";

import { PageHeader } from "../../components";

export default function News() {
    const news = useNews((s) => s.news);
    const error = useNews((s) => s.error);
    const setPost = useNews((s) => s.setPost);
    const markRead = useNews((s) => s.markRead);
    const { id } = useParams();
    const userId = useUserStore((s) => s.user?.id);

    useEffect(() => {
        if (userId) api.news.getNews(userId);
    }, [userId]);

    const post = id && news ? news.find((post) => String(post.id) === id) : undefined;

    useLayoutEffect(() => {
        if (id) window.scrollTo(0, 0);
    }, [id]);

    useEffect(() => {
        if (post) markRead(post.id);
    }, [post?.id, markRead]);

    if (error) return <p className={styles.newsStatus} role="alert">Couldn't load the news! Please refresh and try again.</p>;
    if (!news) return <p className={styles.newsStatus} role="status">Loading...</p>;

    if (id) {
        if (!post) return <div className={styles.newsStatus}>
            <p>This post does not exist.</p>
            <Link to="/news">Back to news</Link>
        </div>;

        return <Article post={post} onPostChange={setPost} />;
    }

    const [latest, ...rest] = news;

    return (
        <>
            <PageHeader>News</PageHeader>
            {!latest && <p className={styles.newsStatus}>No news posts yet.</p>}

            {latest && <FeaturedPost post={latest} />}

            {rest.length > 0 && <div className={styles.posts}>
                {rest.map((post) => (
                    <Post
                        key={post.id}
                        post={post}
                    />
                ))}
            </div>}
        </>
    );
}
