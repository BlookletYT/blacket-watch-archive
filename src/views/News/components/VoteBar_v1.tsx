import styles from "../news.module.scss";

import { VoteBarProps } from "../news.d";

export default function VoteBar({ post, disabled, onVote }: VoteBarProps) {
    const vote = (value: boolean) => {
        if (!disabled) onVote(value);
    };

    return (
        <div className={styles.articleVoteBar}>
            <div
                className={styles.articleVoteButton}
                data-type="up"
                data-active={post.myVote === true}
                onClick={() => vote(true)}
            >
                <i className="fas fa-arrow-up" aria-hidden="true" />
                {post.votes.upvotes.toLocaleString()}
            </div>

            <div
                className={styles.articleVoteButton}
                data-type="down"
                data-active={post.myVote === false}
                onClick={() => vote(false)}
            >
                <i className="fas fa-arrow-down" aria-hidden="true" />
                {post.votes.downvotes.toLocaleString()}
            </div>
        </div>
    );
}
