import { useEffect, useRef, useState } from "react";
import { useModal } from "@stores/ModalStore/index";
import { useUser } from "@stores/UserStore";
import { useResource } from "@stores/ResourceStore/index";
import { api, ApiError } from "@api/index";
import { getErrorMessage } from "@functions/blacket/getErrorMessage";
import { ASSETS } from "@constants/index";
import { Modal, Button, Form, ErrorContainer, Blook, Input, Textfit } from "@components/index";
import styles from "../inventory.module.scss";

import { SellBlooksModalProps } from "../inventory";
import { SHINY_SELL_MULTIPLIER } from "@blacket/common";

export default function SellBlooksModal({ blook, shiny }: SellBlooksModalProps) {
    const { user } = useUser();

    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [selectedBlooks, setSelectedBlooks] = useState<number[]>([]);

    const closeModal = useModal((s) => s.closeModal);
    const resourceIdToPath = useResource((s) => s.resourceIdToPath);

    const inputRef = useRef<HTMLInputElement>(null);

    const submit = () => {
        setLoading(true);
        if (selectedBlooks.length === 0) {
            setLoading(false);
            return setError("Please select at least one blook to sell.");
        }

        api.blooks.sellBlooks({ blooks: selectedBlooks })
            .then(() => closeModal())
            .catch((err: ApiError) => setError(getErrorMessage(err)))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    if (!user) return null;

    const owned = user.blooks.filter((userBlook) => userBlook.blookId === blook.id && userBlook.shiny === shiny);
    const ownedSorted = [...owned].sort((a, b) => (b.serial || 0) - (a.serial || 0));

    const getUserBlookQuantity = () => owned.length;

    const selectFirst = (quantity: number) => setSelectedBlooks(ownedSorted.slice(0, quantity).map((userBlook) => userBlook.id));

    return (
        <>
            {/* <Modal.ModalHeader>Sell {shiny && "Shiny"} {blook.name} Blook(s) for {blook.price * (shiny ? SHINY_SELL_MULTIPLIER : 1)} tokens</Modal.ModalHeader> */}

            {/* <Modal.ModalBody>Please select the blooks you would like to sell.</Modal.ModalBody> */}

            <div className={styles.sellBlooksFlex} style={{ height: "10rem" }}>
                <div className={styles.sellBlooksContainer}>
                    <div className={styles.sellBlooks}>
                        {ownedSorted.map((userBlook) => <div
                            key={userBlook.id}
                            className={styles.sellBlook}
                            data-selected={selectedBlooks.includes(userBlook.id) ? "true" : "false"}
                            onClick={() => {
                                if (selectedBlooks.includes(userBlook.id)) setSelectedBlooks((prev) => prev.filter((id) => id !== userBlook.id));
                                else setSelectedBlooks((prev) => [...prev, userBlook.id]);
                            }}
                        >
                            <div className={styles.sellBlookImageContainer}>
                                <Blook
                                    className={styles.sellBlookImage}
                                    src={resourceIdToPath(blook.imageId)}
                                    shiny={userBlook.shiny}
                                />
                            </div>

                            <div className={styles.sellBlookInformation}>
                                <div>{shiny && "Shiny"} {blook.name}</div>
                                <div>Serial: {userBlook.serial ? `#${userBlook.serial}` : "V2 Blook (N/A)"}</div>
                            </div>
                        </div>)
                        }
                    </div>
                </div>

                <div className={styles.sellBlooksQuantityContainer}>
                    <Textfit className={styles.sellBlookBlookName} mode="single" min={0} max={40}>
                        {shiny && "Shiny"} {blook.name}
                    </Textfit>

                    <div className={styles.sellBlookHoldInput}>
                        <div className={styles.sellBlookInput}>
                            <Form style={{ width: "75px", margin: "0 0 0 -5px" }} onSubmit={submit}>
                                <Input ref={inputRef} value={selectedBlooks.length.toString()} style={{ fontSize: "25px", margin: "0 4px" }} onChange={(e) => {
                                    const value = e.target.value;
                                    const parsedValue = parseInt(value);

                                    if (value.match(/[^0-9]/)) return;
                                    if (parsedValue < 1 && value !== "") return;
                                    if (parsedValue > getUserBlookQuantity()) return setSelectedBlooks(owned.map((userBlook) => userBlook.id));

                                    if (value === "") return setSelectedBlooks([]);
                                    selectFirst(parsedValue);

                                    setError("");
                                }} autoComplete="off" />
                            </Form>
                            <p style={{ fontSize: "25px", margin: 0 }}>/ {getUserBlookQuantity()}</p>
                        </div>
                        <div className={styles.sellBlookExtraOptions}>
                            <button
                                className={styles.sellBlookExtraOptionButton}
                                onClick={() => {
                                    const newQuantity = Math.min(selectedBlooks.length + 1, getUserBlookQuantity());
                                    selectFirst(newQuantity);
                                    setError("");
                                }}
                            >
                                +1
                            </button>
                            {getUserBlookQuantity() >= 5 && (
                                <button
                                    className={styles.sellBlookExtraOptionButton}
                                    onClick={() => {
                                        const newQuantity = Math.min(selectedBlooks.length + 5, getUserBlookQuantity());
                                        selectFirst(newQuantity);
                                        setError("");
                                    }}
                                >
                                    +5
                                </button>
                            )}
                            {getUserBlookQuantity() >= 10 && (
                                <button
                                    className={styles.sellBlookExtraOptionButton}
                                    onClick={() => {
                                        const newQuantity = Math.min(selectedBlooks.length + 10, getUserBlookQuantity());
                                        selectFirst(newQuantity);
                                        setError("");
                                    }}
                                >
                                    +10
                                </button>
                            )}
                            {(
                                <button
                                    className={styles.sellBlookExtraOptionButton}
                                    onClick={() => {
                                        const newQuantity = getUserBlookQuantity() - 1;
                                        selectFirst(newQuantity);
                                        setError("");
                                    }}
                                >
                                    1 LEFT
                                </button>
                            )}
                            <button
                                className={styles.sellBlookExtraOptionButton}
                                onClick={() => {
                                    setSelectedBlooks([]);
                                    setError("");
                                }}
                            >
                                <i className="fa-solid fa-arrows-rotate" />
                            </button>
                        </div>
                    </div>
                </div>
            </div >

            {error !== "" && <ErrorContainer>{error}</ErrorContainer>
            }

            <Modal.ModalButtonContainer loading={loading}>
                <Button.GenericButton onClick={submit} type="submit">
                    Sell for <img src={ASSETS.ICONS.DIAMOND} style={{ width: "20px", margin: "0 7px" }} /> {(selectedBlooks.length * blook.price * (shiny ? SHINY_SELL_MULTIPLIER : 1)).toLocaleString()} diamonds
                </Button.GenericButton>

                <Button.GenericButton onClick={closeModal}>Cancel</Button.GenericButton>
            </Modal.ModalButtonContainer>
        </>
    );
}
