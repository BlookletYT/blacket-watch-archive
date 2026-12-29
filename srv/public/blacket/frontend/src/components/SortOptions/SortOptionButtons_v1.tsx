import { Button } from "@components/index";
import { getNextSort } from "./getNextSort";
import combineClasses from "@functions/core/combineClasses";
import styles from "./sortOptions.module.scss";

import { SortDirection, SortOptionButtonsProps } from "./sortOptions.d";

export default function SortOptionButtons<F extends string | number>({ options, sort, onChange, buttonClassName }: SortOptionButtonsProps<F>) {
    return options.map((option) => {
        const active = sort?.field === option.field;
        const ascending = sort?.direction === SortDirection.ASCENDING;
        const flipped = active && sort.direction !== option.defaultDirection;

        return (
            <Button.ToggleButton
                key={option.field}
                className={buttonClassName}
                active={active}
                icon={option.icon}
                title={!active ? `Sort by ${option.label.toLowerCase()}` : flipped ? "Click to turn sorting off" : "Click to flip"}
                onClick={() => onChange(getNextSort(sort, option))}
            >
                <span>{option.label}</span>
                {active && <i className={combineClasses([styles.sortDirectionIcon, "fas", `fa-arrow-${ascending ? "up" : "down"}`])} />}
            </Button.ToggleButton>
        );
    });
}
