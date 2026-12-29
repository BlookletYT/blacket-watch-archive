import { Link } from "react-router-dom";
import { Button, Markdown, Username } from "@components/index";
import { useNews } from "@stores/NewsStore/index";
import { getNewsPostImage, getNewsTransitionStyle } from "../functions";
import styles from "../news.module.scss";

import { FeaturedPostProps } from "../news.d";

export default function FeaturedPost({ post }: FeaturedPostProps) {
    const unread = useNews((state) => !state.readIds.includes(post.id));
    const image = getNewsPostImage(post);
    const createdAt = new Date(post.createdAt);

    return (
        <section className={styles.featured} aria-labelledby={`featured-${post.id}`}>
            <div className={styles.featuredImageWrapper}>
                <img
                    className={styles.featuredImage}
                    src={image || window.errorImage}
                    alt=""
                    draggable={false}
                    style={getNewsTransitionStyle(post.id, "image")}
                />
            </div>

            <div className={styles.featuredBody}>
                <h2 id={`featured-${post.id}`} className={styles.featuredTitle} style={getNewsTransitionStyle(post.id, "title")}>
                    <Link to={`/news/${post.id}`} viewTransition>{post.title}</Link>
                </h2>

                <div className={styles.featuredMeta}>
                    {unread && <span className={styles.featuredNew}>NEW</span>}
                    <Username user={post.author} />
                    <span aria-hidden="true">·</span>
                    <time dateTime={createdAt.toISOString()}>
                        {createdAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    </time>

                    <div className={styles.featuredVotes}>
                        <span className={styles.postScoreUpvote} aria-label={`${post.votes.upvotes} upvotes`}>
                            <i className="fas fa-arrow-up" aria-hidden="true" />
                            {post.votes.upvotes.toLocaleString()}
                        </span>
                        <span className={styles.postScoreDownvote} aria-label={`${post.votes.downvotes} downvotes`}>
                            <i className="fas fa-arrow-down" aria-hidden="true" />
                            {post.votes.downvotes.toLocaleString()}
                        </span>
                    </div>
                </div>

                <div className={styles.featuredExcerpt}>
                    <Markdown>{post.content}</Markdown>
                </div>

                <Button.GenericButton
                    to={`/news/${post.id}`}
                    icon="fas fa-newspaper"
                    className={styles.featuredButton}
                    viewTransition
                >
                    Read the post
                </Button.GenericButton>
            </div>
        </section>
    );
}
