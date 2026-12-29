import { forwardRef, useEffect, useState } from "react";
import combineClasses from "@functions/core/combineClasses";
import { ASSETS } from "@constants/index";
import styles from "./water.module.scss";

import { WaterProps } from "./water.d";

// the svg takes its colors from five variables on it and an svg used as a background image cant see these
// so a recolored copy is made by adding a style that sets them again
const recolorWater = (svg: string, color: string) => svg.replace("</svg>", `<style>svg{
    --bg: ${color};
    --web: color-mix(in srgb, ${color}, #fff 20%);
    --rim: color-mix(in srgb, ${color}, #000 13%);
    --foam: color-mix(in srgb, ${color}, #fff 56%);
    --shine: color-mix(in srgb, ${color}, #fff 84%);
}</style></svg>`);

const useWaterImage = (color?: string) => {
    const [image, setImage] = useState<string | null>(color ? null : ASSETS.WATER);

    useEffect(() => {
        if (!color) return setImage(ASSETS.WATER);

        let cancelled = false;
        let url: string | null = null;

        fetch(ASSETS.WATER)
            .then((res) => res.text())
            .then((svg) => {
                if (cancelled) return;

                url = URL.createObjectURL(new Blob([recolorWater(svg, color)], { type: "image/svg+xml" }));
                setImage(url);
            })
            .catch(() => !cancelled && setImage(ASSETS.WATER));

        return () => {
            cancelled = true;

            if (url) URL.revokeObjectURL(url);
        };
    }, [color]);

    return image;
};

const Water = forwardRef<HTMLDivElement, WaterProps>(({ color, className, style, ...props }, ref) => {
    const image = useWaterImage(color);

    return (
        <div
            ref={ref}
            className={combineClasses([styles.water, className])}
            style={{
                backgroundImage: image ? `url('${image}')` : undefined,
                ...style
            }}
            {...props}
        />
    );
});

export default Water;
