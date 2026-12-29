import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useAudio } from "@stores/AudioStore/index";
import { useIsLowPerformance } from "@stores/UserStore/index";
import { AudioChannel } from "@stores/AudioStore/audioStore.d";
import { Loader } from "@components/index";
import PackInstance from "./PackInstance";
import { IRIDESCENT_SOUNDS, MYTHICAL_SOUNDS, PACK_SOUNDS, PACK_TEAR_SOUND, REWARD_SOUNDS, TEAR_PITCH } from "./packConstants";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "./pack3D.module.scss";

import { Pack3DProps, Pack3DRef, PackSounds } from "./pack3D.d";
import { gainToDb } from "tone";

let soundsDefined = false;

const Pack3D = forwardRef<Pack3DRef, Pack3DProps>(({
    texture,
    textureWidth,
    seelTexture = ASSETS.MODELS.PACK_SEEL,
    packWidth = 320,
    rotation = 0,
    mode = "static",
    hoverArea = "pack",
    debug = false,
    finishedDelay = 0,
    background = false,
    paused = false,
    lazy = false,
    onReady,
    onPackClick,
    onFinished,
    onChords,
    className,
    ...props
}, ref) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const instanceRef = useRef<PackInstance | null>(null);

    const [drawn, setDrawn] = useState<boolean>(false);

    const defineSounds = useAudio((s) => s.defineSounds);
    const getSound = useAudio((s) => s.getSound);
    const playSound = useAudio((s) => s.playSound);
    const stopSounds = useAudio((s) => s.stopSounds);
    const lowPerformance = useIsLowPerformance();

    // the instance outlives renders, so it gets callbacks through a ref to always call the latest ones
    const callbacksRef = useRef({ onReady, onPackClick, onFinished, onChords });
    callbacksRef.current = { onReady, onPackClick, onFinished, onChords };

    const sounds: PackSounds = {
        play: (id, rate = 1) => getSound(id).then((sound) => {
            if (sound) sound.playbackRate = rate;

            playSound(id);
        }),
        stop: (ids) => stopSounds(ids)
    };
    const soundsRef = useRef(sounds);
    soundsRef.current = sounds;

    useEffect(() => {
        if (soundsDefined) return;
        soundsDefined = true;

        defineSounds([
            ...[...PACK_SOUNDS, ...REWARD_SOUNDS].map((id) => ({
                id,
                url: `/static/audio/pack/${id}.ogg`,
                options: { channel: AudioChannel.SOUND, randomPitch: id === PACK_TEAR_SOUND ? TEAR_PITCH : undefined }
            })),
            ...Object.entries(MYTHICAL_SOUNDS).map(([id, { path, loop, fadeIn, volume, channel }]) => ({
                id,
                url: path,
                options: { loop, fadeIn, volume: volume === undefined ? undefined : gainToDb(volume), channel }
            })),
            ...Object.entries(IRIDESCENT_SOUNDS).map(([id, { path, loop }]) => ({
                id,
                url: path,
                options: { loop, channel: AudioChannel.SOUND }
            }))
        ]);
    }, []);

    useEffect(() => {
        const instance = new PackInstance(mountRef.current!, canvasRef.current!, {
            texture,
            textureWidth,
            seelTexture,
            packWidth,
            rotation,
            mode,
            hoverArea,
            debug,
            finishedDelay,
            background,
            paused,
            lazy,
            lowPerformance,
            onFirstDraw: () => setDrawn(true),
            onReady: () => callbacksRef.current.onReady?.(),
            onPackClick: () => callbacksRef.current.onPackClick?.(),
            onFinished: () => callbacksRef.current.onFinished?.(),
            onChords: () => callbacksRef.current.onChords?.(),
            sounds: {
                play: (id, rate) => soundsRef.current.play(id, rate),
                stop: (ids) => soundsRef.current.stop(ids)
            }
        });

        instanceRef.current = instance;

        return () => {
            instance.dispose();
            instanceRef.current = null;
            setDrawn(false);
        };
    }, [texture, textureWidth, seelTexture, lazy]);

    useEffect(() => {
        instanceRef.current?.setOptions({ packWidth, rotation, mode, hoverArea, debug, finishedDelay, background, paused, lowPerformance });
    }, [packWidth, rotation, mode, hoverArea, debug, finishedDelay, background, paused, lowPerformance]);

    useImperativeHandle(ref, () => ({
        tear: () => instanceRef.current?.tear(),
        grow: (divine, options) => instanceRef.current?.grow(divine, options),
        mythical: (color, options) => instanceRef.current?.mythical(color, options),
        iridescent: (options) => instanceRef.current?.iridescent(options),
        iridescentRoom: (options) => instanceRef.current?.iridescentRoom(options),
        reset: (resetView) => instanceRef.current?.reset(resetView)
    }), []);

    return (
        <div ref={mountRef} className={combineClasses([styles.container, className])} {...props}>
            <canvas ref={canvasRef} className={styles.canvas} />
            {lazy && !drawn && <div className={styles.loader}><Loader noModal /></div>}
        </div>
    );
});

Pack3D.displayName = "Pack3D";

export default Pack3D;
