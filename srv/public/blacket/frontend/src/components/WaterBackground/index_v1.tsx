import { forwardRef } from "react";
import Water from "@components/Water";
import combineClasses from "@functions/core/combineClasses";
import styles from "./waterBackground.module.scss";

import { WaterBackgroundProps } from "./waterBackground.d";

export default forwardRef<HTMLDivElement, WaterBackgroundProps>(({ className, ...props }, ref) => {
    return <Water ref={ref} className={combineClasses([styles.background, className])} {...props} />;
});
