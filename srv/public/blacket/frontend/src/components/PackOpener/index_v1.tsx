import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { gainToDb } from "tone";
import { useAudio } from "@stores/AudioStore/index";
import { useData } from "@stores/DataStore/index";
import { useInsanePull } from "@stores/InsanePullStore/index";
import { useResource } from "@stores/ResourceStore/index";
import { getUserAvatarPath, useUser } from "@stores/UserStore/index";
import ParticleCanvas from "@components/ParticleCanvas/index";
import Pack3D from "@components/Pack3D/index";
import type { Pack3DRef } from "@components/Pack3D/pack3D.d";
import type { ParticleCanvasRef } from "@components/ParticleCanvas/particleCanvas.d";
import { ANGELIC_CHORDS_SOUND, MYTHICAL_REVEAL_FADE, MYTHICAL_WHITE_HOLD } from "@components/Pack3D/packConstants";
import OpenPackBlook from "./components/OpenPackBlook";
import styles from "./packOpener.module.scss";

import { PackOpenerProps, PackOpenerRef, PackOpening } from "./packOpener.d";
import { RarityAnimationTypeEnum } from "@blacket/types";

const AMBIENCE_VOLUME = gainToDb(0.1);
const AMBIENCE_FADE_IN = 2;

const NO_PARTICLE_TYPES: string[] = [RarityAnimationTypeEnum.MYTHICAL, RarityAnimationTypeEnum.IRIDESCENT];
const COVERING_TYPES: string[] = [RarityAnimationTypeEnum.CHROMA, RarityAnimationTypeEnum.DIVINE, RarityAnimationTypeEnum.MYTHICAL, RarityAnimationTypeEnum.IRIDESCENT];

const RARITY_SOUNDS: Record<string, string> = {
    [RarityAnimationTypeEnum.COMMON]: "common",
    [RarityAnimationTypeEnum.RARE]: "rare",
    [RarityAnimationTypeEnum.EPIC]: "epic",
    [RarityAnimationTypeEnum.LEGENDARY]: "legendary"
};
const STOPPABLE_SOUNDS = Object.values(RARITY_SOUNDS);

const SETTLE_TIMES: Record<string, number> = {
    [RarityAnimationTypeEnum.LEGENDARY]: 1300,
    [RarityAnimationTypeEnum.CHROMA]: 3300,
    [RarityAnimationTypeEnum.DIVINE]: 6300,
    [RarityAnimationTypeEnum.MYTHICAL]: 15300,
    [RarityAnimationTypeEnum.IRIDESCENT]: 35300
};
const SHINY_SETTLE_TIME = 1000;

const PackOpener = forwardRef<PackOpenerRef, PackOpenerProps>(({
    pack,
    texture,
    isNew = false,
    mode = "pointer",
    debug = false,
    background = false,
    onReady,
    onPackClick,
    onSettled,
    children
}, ref) => {
    const { user } = useUser();
    const playSound = useAudio((s) => s.playSound);
    const stopSounds = useAudio((s) => s.stopSounds);
    const setVolume = useAudio((s) => s.setVolume);
    const getSound = useAudio((s) => s.getSound);
    const packs = useData((s) => s.packs);
    const getBlookById = useData((s) => s.getBlookById);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);
    const isPlaying = useInsanePull((s) => s.isPlaying);
    const setIsPlaying = useInsanePull((s) => s.setIsPlaying);
    const setVideo = useInsanePull((s) => s.setVideo);

    const [run, setRun] = useState<(PackOpening & { id: number; }) | null>(null);
    // the blook only shows up once the pack says its animation is about done
    const [finished, setFinished] = useState<boolean>(false);

    const packRef = useRef<Pack3DRef>(null);
    const particleCanvasRef = useRef<ParticleCanvasRef>(null);
    const spotlightDimmerRef = useRef<HTMLDivElement>(null);
    const isPlayingRef = useRef(isPlaying);
    const runIdRef = useRef(0);

    const onSettledRef = useRef(onSettled);
    onSettledRef.current = onSettled;

    const onPackFinishedRef = useRef<() => void>(() => { });
    const onChordsRef = useRef<() => void>(() => { });
    const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

    const later = (callback: () => void, delay: number) => {
        timeoutsRef.current.push(setTimeout(callback, delay));
    };

    const clearLater = () => {
        timeoutsRef.current.forEach(clearTimeout);
        timeoutsRef.current = [];
    };

    const hideSpotlight = () => {
        if (spotlightDimmerRef.current) spotlightDimmerRef.current.style.opacity = "0";
    };

    const showSpotlight = () => {
        if (!spotlightDimmerRef.current || isPlayingRef.current) return;

        spotlightDimmerRef.current.style.opacity = "1";

        later(hideSpotlight, 10000);
    };

    const playInsanePull = (video: string) => new Promise<void>((resolve) => {
        setIsPlaying(true);
        setVideo(video);

        const checkVideo = () => {
            if (!isPlayingRef.current) setTimeout(resolve, 1000);
            else setTimeout(checkVideo, 100);
        };

        setTimeout(checkVideo, 100);
    });

    const playRaritySound = (type: RarityAnimationTypeEnum) => {
        const sound = RARITY_SOUNDS[type];
        if (!sound || !user?.settings) return;
        if (user.settings.onlyRareSounds && sound !== "legendary") return;

        playSound(sound);
    };

    const setAmbience = () => {
        setVolume(`pack-ambience-${pack.id}`, AMBIENCE_VOLUME);

        for (const p of packs.filter((p) => p.id !== pack.id)) {
            setVolume(`pack-ambience-${p.id}`, -Infinity);
        }
    };

    const muteAmbience = () => {
        setVolume(`pack-ambience-${pack.id}`, -Infinity);
    };

    const unmuteAmbienceAfterChords = async () => {
        const chords = await getSound(ANGELIC_CHORDS_SOUND);
        const duration = chords?.loaded ? chords.buffer.duration * 1000 / chords.playbackRate : 0;

        later(async () => {
            const ambience = await getSound(`pack-ambience-${pack.id}`);
            ambience?.volume.rampTo(AMBIENCE_VOLUME, AMBIENCE_FADE_IN);
        }, duration);
    };

    const reset = (resetView = false) => {
        clearLater();
        particleCanvasRef.current?.stop();
        packRef.current?.reset(resetView);
        hideSpotlight();
        setAmbience();

        setRun(null);
        setFinished(false);
    };

    useImperativeHandle(ref, () => ({
        start: (opening) => {
            setFinished(false);
            setRun({ ...opening, id: ++runIdRef.current });
        },
        reset,
        stop: (resetView = false) => {
            stopSounds(STOPPABLE_SOUNDS);
            reset(resetView);
        }
    }));

    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    useEffect(() => {
        setAmbience();

        return muteAmbience;
    }, [pack.id]);

    useEffect(() => {
        // the ref is already gone by the time this cleans up
        const particleCanvas = particleCanvasRef.current;

        return () => {
            clearLater();
            particleCanvas?.stop();
            stopSounds(STOPPABLE_SOUNDS);
        };
    }, []);

    // it's in an effect so that the particles have this run's color and type by the time it starts them
    useEffect(() => {
        if (!run) return;

        const { type, color, userBlook } = run;

        const blook = userBlook && getBlookById(userBlook.blookId);
        const video = blook?.video ? resourceIdToPath(blook.video.resourceId) : undefined;
        const settle = (SETTLE_TIMES[type] ?? 0) + (userBlook?.shiny ? SHINY_SETTLE_TIME : 0);

        const settled = (delay: number) => later(() => onSettledRef.current?.(), delay + settle);
        const startParticles = () => {
            if (!video && !NO_PARTICLE_TYPES.includes(type)) particleCanvasRef.current?.start();
        };

        later(() => playRaritySound(type), 500);
        particleCanvasRef.current?.stop();

        onPackFinishedRef.current = () => setFinished(true);
        onChordsRef.current = () => { };

        switch (type) {
            case RarityAnimationTypeEnum.MYTHICAL:
                packRef.current?.mythical(color, {
                    onCut: muteAmbience,
                    onRevealed: () => {
                        later(startParticles, MYTHICAL_WHITE_HOLD);
                        settled(MYTHICAL_WHITE_HOLD + MYTHICAL_REVEAL_FADE);
                    }
                });
                onChordsRef.current = unmuteAmbienceAfterChords;
                break;

            case RarityAnimationTypeEnum.IRIDESCENT:
                packRef.current?.iridescent({
                    avatar: getUserAvatarPath(user ?? null),
                    name: user?.username ?? "",
                    onCut: muteAmbience,
                    onRevealed: () => {
                        if (!video) settled(0);
                    },
                    holdChords: video ? () => playInsanePull(video).then(() => settled(0)) : undefined
                });
                onChordsRef.current = unmuteAmbienceAfterChords;
                break;

            case RarityAnimationTypeEnum.CHROMA:
            case RarityAnimationTypeEnum.DIVINE:
                packRef.current?.grow(type === RarityAnimationTypeEnum.DIVINE, {
                    holdPop: video ? () => playInsanePull(video) : undefined,
                    onGrown: () => {
                        startParticles();
                        settled(1000);
                    }
                });
                break;

            default:
                packRef.current?.tear();
                startParticles();
                onPackFinishedRef.current = () => {
                    setFinished(true);
                    settled(700);
                };
                break;
        }
    }, [run?.id]);

    return (
        <>
            <style>{"body{overflow:hidden}"}</style>

            <div className={styles.openModal} style={isPlaying ? { display: "none" } : {}}>
                <div ref={spotlightDimmerRef} className={styles.spotlightDimmer} style={{ pointerEvents: "none" }} />

                <div className={styles.openModalBackground}>
                    <img src={resourceIdToPath(pack.backgroundId)} />
                </div>

                <ParticleCanvas
                    ref={particleCanvasRef}
                    color={run?.color ?? "#ffffff"}
                    animationType={run?.type as RarityAnimationTypeEnum}
                    images={Array.from({ length: 8 }, (_, i) => `/static/particles/${i + 1}.png`)}
                    className={styles.canvas}
                />

                <Pack3D
                    key={pack.id}
                    ref={packRef}
                    texture={texture ?? resourceIdToPath(pack.imageId)}
                    mode={mode}
                    debug={debug}
                    background={background}
                    onReady={onReady}
                    onPackClick={onPackClick}
                    onFinished={() => onPackFinishedRef.current()}
                    onChords={() => {
                        showSpotlight();
                        onChordsRef.current();
                    }}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        zIndex: run && COVERING_TYPES.includes(run.type) ? 2 : undefined
                    }}
                />

                {run?.userBlook && finished && <OpenPackBlook key={run.id} userBlook={run.userBlook} animate={true} isNew={isNew} />}

                {children}
            </div>
        </>
    );
});

PackOpener.displayName = "PackOpener";

export default PackOpener;
