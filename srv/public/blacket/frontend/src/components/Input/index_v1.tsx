import { forwardRef } from "react";
import combineClasses from "@functions/core/combineClasses";
import styles from "./input.module.scss";

import { InputProps } from "./input.d";

const Input = forwardRef<HTMLInputElement, InputProps>(({ icon, containerProps, className, ...props }, ref) => <div className={combineClasses([styles.inputContainer, className])} {...containerProps}>
    {icon && <i className={icon} />}
    <input data-icon={icon ? true : false} ref={ref} {...props} />
</div>);

export default Input;
