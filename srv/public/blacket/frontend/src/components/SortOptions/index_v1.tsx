import SortOptionButtons from "./SortOptionButtons";
import combineClasses from "@functions/core/combineClasses";
import styles from "./sortOptions.module.scss";

import { SortOptionsProps } from "./sortOptions.d";

export default function SortOptions<F extends string | number>({ options, sort, onChange, label, className, ...props }: SortOptionsProps<F>) {
    return (
        <div className={combineClasses([styles.sortBar, className])} {...props}>
            {label && <span className={styles.sortBarLabel}>{label}</span>}

            <SortOptionButtons options={options} sort={sort} onChange={onChange} />
        </div>
    );
}

export { default as SortOptionsModal } from "./SortOptionsModal";
export { getNextSort } from "./getNextSort";
