import { useState } from "react";
import { useModal } from "@stores/ModalStore/index";
import { Button, Modal } from "@components/index";
import SortOptionButtons from "./SortOptionButtons";
import styles from "./sortOptions.module.scss";

import { Sort, SortOptionsModalProps } from "./sortOptions.d";

export default function SortOptionsModal<F extends string | number>({ options, sort: initialSort, onChange, title = "Sort" }: SortOptionsModalProps<F>) {
    const closeModal = useModal((s) => s.closeModal);

    const [sort, setSort] = useState<Sort<F> | null>(initialSort);

    return (
        <>
            <Modal.ModalHeader>{title}</Modal.ModalHeader>

            <div className={styles.sortModalOptions}>
                <SortOptionButtons
                    options={options}
                    buttonClassName={styles.sortModalButton}
                    sort={sort}
                    onChange={(next) => {
                        setSort(next);
                        onChange(next);
                    }}
                />
            </div>

            <Modal.ModalButtonContainer>
                <Button.GenericButton onClick={closeModal}>Done</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
