import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useResource } from "@stores/ResourceStore/index";
import { useSocket } from "@stores/SocketStore/index";
import { useUserStore, getUserAvatarPath } from "@stores/UserStore/index";
import { useCachedUser } from "@stores/CachedUserStore/index";
import { useAudio } from "@stores/AudioStore/index";
import { useInsanePull } from "@stores/InsanePullStore/index";
import { FALLBACK_TEXTURE_PATH } from "@components/Pack3D/packConstants";
import styles from "../insanePullStore.module.scss";

import type { Pack3DRef } from "@components/Pack3D/pack3D.d";

// this is mounted on every page so only load threejs when needed
const Pack3D = lazy(() => import("@components/Pack3D/index"));

import { SocketMarketInsanePullEntity, SocketMessageType } from "@blacket/types";

export default function InsanePullUI() {
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const socket = useSocket((s) => s.socket);
    const connected = useSocket((s) => s.connected);
    const user = useUserStore((s) => s.user);
    const stopAllSounds = useAudio((s) => s.stopAllSounds);
    const video = useInsanePull((s) => s.video);
    const setVideo = useInsanePull((s) => s.setVideo);
    const setIsPlaying = useInsanePull((s) => s.setIsPlaying);
    const addCachedUser = useCachedUser((s) => s.addCachedUser);

    const videoRef = useRef<HTMLVideoElement>(null);
    const roomRef = useRef<Pack3DRef>(null);
    // someone else's insane pull, which first plays the iridescent room with their avatar and username
    const [watching, setWatching] = useState<{ avatar: string, name: string, video: string; } | null>(null);
    const navigate = useNavigate();

    const fullscreen = () => {
        switch (document.documentElement.requestFullscreen) {
            case undefined:
                if ((document.documentElement as any).webkitRequestFullscreen) (document.documentElement as any).webkitRequestFullscreen();
                if ((document.documentElement as any).msRequestFullscreen) (document.documentElement as any).msRequestFullscreen();

                break;
            default:
                document.documentElement.requestFullscreen();
        }
    };

    const onInsanePull = (data: SocketMarketInsanePullEntity) => {
        if (user?.id === data.userId) return;

        navigate("/chat");

        const video = resourceIdToPath(data.videoId);

        addCachedUser(data.userId)
            .then((player) => setWatching({ avatar: getUserAvatarPath(player), name: player.username, video }))
            // without knowing who it was there's nobody to put in the room, so it's just the video
            .catch(() => setVideo(video));
    };

    useEffect(() => {
        if (!video) return;

        const vid = videoRef.current;
        if (!vid) return;

        // weird workaround for autoplay issues
        vid.pause();

        stopAllSounds();

        const handleCanPlayThrough = () => {
            fullscreen();

            vid.style.opacity = String(1);
            vid.play();

            vid.removeEventListener("canplaythrough", handleCanPlayThrough);
        };

        vid.addEventListener("canplaythrough", handleCanPlayThrough);
    }, [video]);

    useEffect(() => {
        if (!connected || !socket) return;

        socket.on(SocketMessageType.MARKET_INSANE_PULL, onInsanePull);

        return () => {
            socket.off(SocketMessageType.MARKET_INSANE_PULL, onInsanePull);
        };
    }, [connected, socket]);

    if (!user) return null;

    if (video) return (<>
        <style>{"body{overflow:hidden}"}</style>

        <video
            ref={videoRef}
            src={video}
            className={styles.video}
            autoPlay={true}
            muted={false}
            playsInline
            onEnded={() => {
                setIsPlaying(false);

                videoRef.current!.onpause = null;

                videoRef.current!.style.opacity = String(0);

                setTimeout(() => {
                    document.exitFullscreen();

                    setVideo(null);
                }, 5000);
            }}
            onContextMenu={(e) => e.preventDefault()}
        />
    </>);
    else if (watching) return (<>
        <style>{"body{overflow:hidden}"}</style>

        <div className={styles.room} onContextMenu={(e) => e.preventDefault()}>
            <Suspense fallback={null}>
                <Pack3D
                    ref={roomRef}
                    texture={FALLBACK_TEXTURE_PATH}
                    onReady={() => roomRef.current?.iridescentRoom({
                        avatar: watching.avatar,
                        name: watching.name,
                        onRevealed: () => {
                            setWatching(null);
                            setVideo(watching.video);
                        }
                    })}
                />
            </Suspense>
        </div>
    </>);
    else return null;
}
