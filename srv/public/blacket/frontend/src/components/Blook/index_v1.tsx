import { memo, useEffect, useState } from "react";
import { useIsLowPerformance } from "@stores/UserStore/index";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "./blook.module.scss";

import { BlookProps } from "./blook.d";

const ERROR_IMAGE_WIDTH = 900;
const ERROR_IMAGE_HEIGHT = 1035;
const ERROR_IMAGE_FONT = "Puffet";
const _cache = new Map<string, string>();
const _pending = new Map<string, Promise<string>>();

const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const lines: string[] = [];
    let line = "";

    for (const word of text.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;

        if (line && ctx.measureText(candidate).width > maxWidth) {
            lines.push(line);
            line = word;
        } else line = candidate;
    }

    if (line) lines.push(line);

    return lines;
};

const generateErrorImage = async (name?: string): Promise<string> => {
    if (!name) return ASSETS.ICONS.ERROR;

    await document.fonts.load(`100px "${ERROR_IMAGE_FONT}"`).catch(() => null);

    const canvas = document.createElement("canvas");
    canvas.width = ERROR_IMAGE_WIDTH;
    canvas.height = ERROR_IMAGE_HEIGHT;

    const ctx = canvas.getContext("2d");
    if (!ctx) return ASSETS.ICONS.ERROR;

    const padding = 60;
    const maxWidth = ERROR_IMAGE_WIDTH - padding * 2;
    const maxHeight = ERROR_IMAGE_HEIGHT - padding * 2;

    // shrink the font until the wrapped text fits inside the canvas
    let fontSize = 220;
    let lines: string[] = [];
    while (fontSize > 20) {
        ctx.font = `${fontSize}px "${ERROR_IMAGE_FONT}", sans-serif`;
        lines = wrapText(ctx, name, maxWidth);

        const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        if (widest <= maxWidth && lines.length * fontSize * 1.1 <= maxHeight) break;

        fontSize -= 10;
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = fontSize / 6;
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#fff";

    const lineHeight = fontSize * 1.1;
    const startY = ERROR_IMAGE_HEIGHT / 2 - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((l, i) => {
        const y = startY + i * lineHeight;
        ctx.strokeText(l, ERROR_IMAGE_WIDTH / 2, y);
        ctx.fillText(l, ERROR_IMAGE_WIDTH / 2, y);
    });

    return canvas.toDataURL("image/png");
};

const loadImage = (src: string, alt?: string): Promise<string> => {
    let pending = _pending.get(src);

    if (!pending) {
        pending = fetch(src)
            .then((res) => {
                if (!res.ok) throw new Error();
                return res.arrayBuffer();
            })
            .then((buffer) => URL.createObjectURL(new Blob([buffer])))
            .catch(() => generateErrorImage(alt))
            .then((image) => {
                _cache.set(src, image);
                _pending.delete(src);

                return image;
            });

        _pending.set(src, pending);
    }

    return pending;
};

export default memo(function Blook({ custom = false, shiny = false, big = false, allowPushing = false, src, alt, draggable, className, objectFit, ...props }: BlookProps) {
    const [image, setImage] = useState<string | null>(() => _cache.get(src) ?? null);
    const lowPerformance = useIsLowPerformance();

    useEffect(() => {
        const cached = _cache.get(src);
        if (cached) return setImage(cached);

        loadImage(src, alt).then(setImage);
    }, [src, alt]);

    return (
        <>
            <div
                className={combineClasses([className, styles.blook, !allowPushing && styles.fixedBox])}
                style={{
                    filter: shiny ? `
                        ${!lowPerformance
                            ? "drop-shadow(0px 0px 4px #fff)"
                            : "drop-shadow(2px 0px 0 white) drop-shadow(0px 2px 0 white) drop-shadow(-2px -0px 0 white) drop-shadow(-0px -2px 0 white)"
                        }
                        hue-rotate(90deg)
                    ` : undefined,
                    transform: big ? "scale(1.5)" : undefined,
                    marginLeft: big ? "15px" : undefined,
                    marginRight: big ? "15px" : undefined,
                    ...props.style
                }}
                {...props}
            >
                {custom && <div className={styles.customIndicatorContainer}>
                    <div className={styles.customIndicator}>
                        <span>C</span>
                    </div>
                </div>}

                {image && <div className={!allowPushing ? styles.overflowContent : styles.content}>
                    {!lowPerformance && shiny && <>
                        <div
                            style={{ maskImage: `url('${image.replaceAll("'", "\\'")}` }}
                            className={styles.overlay}
                        />

                        <div
                            style={{ maskImage: `url('${image.replaceAll("'", "\\'")}` }}
                            className={styles.shimmerOverlay}
                        />
                    </>}

                    <img
                        className={styles.image}
                        style={objectFit ? {
                            objectFit: objectFit,
                            borderRadius: objectFit === "cover" ? "10%" : undefined
                        } : {}}
                        src={image}
                        alt={alt}
                        draggable={draggable}
                    />
                </div>}
            </div>
        </>
    );
});
