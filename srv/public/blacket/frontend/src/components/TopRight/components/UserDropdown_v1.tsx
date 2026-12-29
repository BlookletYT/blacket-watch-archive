import { memo } from "react";
import { Link } from "react-router-dom";
import { useModal } from "@stores/ModalStore/index";
import { useUserStore, getUserAvatarPath } from "@stores/UserStore/index";
import { Blook, Modal, Username } from "@components/index";
import combineClasses from "@functions/core/combineClasses";
import styles from "../topRight.module.scss";

export default memo(function UserDropdown() {
    const createModal = useModal((s) => s.createModal);
    const user = useUserStore((s) => s.user!);

    return (
        <div className={styles.userContainer}>
            <div className={styles.userLeft}>
                <div className={styles.userLeftAvatar}>
                    <Blook
                        src={getUserAvatarPath(user)}
                        shiny={user.avatar?.shiny}
                        draggable={false}
                    />
                </div>

                <Username user={user} />
            </div>

            <i className={combineClasses([styles.userDropdownIcon, "fas fa-angle-down"])} />

            <div className={styles.userDropdown}>
                <Link to="/settings">
                    <i className="fas fa-cog" /> Settings
                </Link>

                <Link to="/login" onClick={(e) => {
                    e.preventDefault();

                    createModal(<Modal.LogoutModal />);
                }}>
                    <i className="fas fa-sign-out-alt" /> Logout
                </Link>
            </div>
        </div>
    );
});
