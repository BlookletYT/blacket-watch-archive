import { useMemo } from "react";
import combineClasses from "@functions/core/combineClasses";
import { lerp } from "@functions/core/mathematics";
import styles from "./wave.module.scss";

import { WaveProps } from "./wave.d";

const VIEW_BOX_WIDTH = 1000;
const HORIZONTAL_JITTER = 0.3;

const generatePath = (minHeight: number, maxHeight: number, minWaves: number, maxWaves: number): string => {
    const waves = Math.max(1, Math.floor(lerp(minWaves, maxWaves + 1, Math.random())));
    const middleHeight = (minHeight + maxHeight) / 2;

    const lastIndex = waves * 2;
    const spacing = VIEW_BOX_WIDTH / lastIndex;

    const points = Array.from({ length: lastIndex + 1 }, (_, index) => {
        const isEdge = index === 0 || index === lastIndex;
        const isDip = index % 2 === 1;

        return {
            x: index * spacing + (isEdge ? 0 : lerp(-HORIZONTAL_JITTER, HORIZONTAL_JITTER, Math.random()) * spacing),
            y: isDip ? lerp(middleHeight, maxHeight, Math.random()) : lerp(minHeight, middleHeight, Math.random())
        };
    });

    let path = `M0,0 L0,${points[0].y}`;

    for (let index = 1; index < points.length; index++) {
        const previous = points[index - 1];
        const current = points[index];
        const middleX = (previous.x + current.x) / 2;

        path += ` C${middleX},${previous.y} ${middleX},${current.y} ${current.x},${current.y}`;
    }

    return `${path} L${VIEW_BOX_WIDTH},0 Z`;
};

export default function Wave({
    color = "var(--primary-color)",
    minHeight = 55,
    maxHeight = 100,
    minWaves = 2,
    maxWaves = 3,
    flip = false,
    className,
    ...props
}: WaveProps) {
    const path = useMemo(() => generatePath(minHeight, maxHeight, minWaves, maxWaves), [minHeight, maxHeight, minWaves, maxWaves]);

    return (
        <svg
            className={combineClasses([styles.wave, className])}
            width="100%"
            height={maxHeight}
            viewBox={`0 0 ${VIEW_BOX_WIDTH} ${maxHeight}`}
            preserveAspectRatio="none"
            aria-hidden
            {...props}
        >
            <path d={path} fill={color} transform={flip ? `translate(0 ${maxHeight}) scale(1 -1)` : undefined} />
        </svg>
    );
}
