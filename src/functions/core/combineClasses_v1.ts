export type ClassValue = string | false | null | undefined | 0;

/**
 * Joins class names with a single space, skipping any falsy values.
 *
 * @example combineClasses([styles.button, active && styles.active, className])
 */
export default function combineClasses(classes: ClassValue[]): string {
    return classes.filter(Boolean).join(" ");
}
