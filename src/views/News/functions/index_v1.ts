import { CSSProperties } from "react";
import { NewsNewsPostEntity } from "@blacket/types";

export const getNewsPostImage = (post: NewsNewsPostEntity): string | null => {
    if (!post.image) return null;
    if (typeof post.image === "string") return post.image;

    return `${import.meta.env.VITE_CDN_URL}/users/${post.image.userId}/${post.image.uploadId}/${post.image.filename}`;
};

export const getNewsTransitionStyle = (postId: number, part: "image" | "title") => ({
    viewTransitionName: `news-${part}-${postId}`,
    viewTransitionClass: `news-${part}`
}) as CSSProperties;
