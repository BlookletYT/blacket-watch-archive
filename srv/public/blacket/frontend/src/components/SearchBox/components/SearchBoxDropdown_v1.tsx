import { useEffect, useRef, useState } from "react";
import { Button } from "@components/index";
import combineClasses from "@functions/core/combineClasses";
import styles from "../searchBox.module.scss";

import { SearchBoxDropdownProps } from "../searchBox.d";

export default function SearchBoxDropdown<T extends string | number>({ value, options, onChange }: SearchBoxDropdownProps<T>) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);

        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const selected = options.find((option) => option.value === value) ?? options[0];

    return (
        <div ref={ref} className={styles.dropdown}>
            <Button.ToggleButton
                className={styles.dropdownButton}
                active={open}
                icon={selected?.icon}
                aria-pressed={undefined}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
            >
                <span>{selected?.label}</span>
                <i className={combineClasses(["fas fa-chevron-down", styles.dropdownChevron])} data-open={open} />
            </Button.ToggleButton>

            {open && (
                <div className={styles.dropdownMenu} role="listbox">
                    {options.map((option) => (
                        <Button.ToggleButton
                            key={option.value}
                            className={styles.dropdownOption}
                            active={option.value === value}
                            icon={option.icon}
                            role="option"
                            aria-pressed={undefined}
                            aria-selected={option.value === value}
                            onClick={() => {
                                onChange(option.value);
                                setOpen(false);
                            }}
                        >
                            <span>{option.label}</span>
                        </Button.ToggleButton>
                    ))}
                </div>
            )}
        </div>
    );
}
