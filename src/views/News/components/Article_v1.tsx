import { useState } from "react";
import styles from "../news.module.scss";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { Markdown, Username } from "@components/index";
import { useLoadedConfig } from "@stores/ConfigStore/index";
import { api } from "@api/index";
import { getNewsPostImage, getNewsTransitionStyle } from "../functions";
import VoteBar from "./VoteBar";

import { ArticleProps } from "../news.d";

const WORDS_PER_MINUTE = 200;

export default function Article({ post, onPostChange }: ArticleProps) {
    const config = useLoadedConfig();
    const [voting, setVoting] = useState(false);

    const createdAt = new Date(post.createdAt);
    const image = getNewsPostImage(post);
    const readMinutes = Math.max(1, Math.round(post.content.split(/\s+/).length / WORDS_PER_MINUTE));

    const vote = (value: boolean) => {
        if (voting) return;

        const previous = post;
        const removing = post.myVote === value;

        const votes = { ...post.votes };
        if (post.myVote === true) votes.upvotes--;
        if (post.myVote === false) votes.downvotes--;
        if (!removing) {
            if (value) votes.upvotes++;
            else votes.downvotes++;
        }

        onPostChange({ ...post, votes, myVote: removing ? undefined : value });
        setVoting(true);

        (removing ? api.news.deleteVote(post.id) : api.news.vote(post.id, { value }))
            .catch(() => onPostChange(previous))
            .finally(() => setVoting(false));
    };

    return <article className={styles.articlePage}>
        <Helmet>
            <title>{`${post.title} | ${config.name}`}</title>
        </Helmet>

        <div className={styles.articleColumn}>
            <Link to="/news" className={styles.articleBack} viewTransition>
                <i className="fas fa-arrow-left" />
                Back to news
            </Link>

            <header className={styles.articleHeader}>
                <h1 style={getNewsTransitionStyle(post.id, "title")}>{post.title}</h1>

                <div className={styles.articleMeta}>
                    <Username user={post.author} />
                    <span aria-hidden="true">·</span>
                    <time dateTime={createdAt.toISOString()}>
                        {createdAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span>{readMinutes} min read</span>

                    <VoteBar post={post} disabled={voting} onVote={vote} />
                </div>
            </header>

            {image && <img
                className={styles.articleCover}
                src={image}
                alt=""
                draggable={false}
                style={getNewsTransitionStyle(post.id, "image")}
            />}

            <div className={styles.articleContent}>
                <Markdown>{post.content}</Markdown>
            </div>

            <footer className={styles.articleFooter}>
                <div className={styles.articleFooterVote}>
                    <span>Enjoyed this post?</span>
                    <VoteBar post={post} disabled={voting} onVote={vote} />
                </div>

                <Link to="/news" className={styles.articleBack} viewTransition>
                    <i className="fas fa-arrow-left" />
                    Back to news
                </Link>
            </footer>
        </div>
    </article>;
}
