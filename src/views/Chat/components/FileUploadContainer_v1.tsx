import { useUser } from "@stores/UserStore";
import { PermissionTypeEnum } from "@blacket/types";
import { MAX_UPLOAD_SIZES } from "@blacket/common";
import { useModal } from "@stores/ModalStore";
import { chatActions } from "@stores/ChatStore/index";
import { ErrorModal } from "@components/Modals";
import { api } from "@api/index";
import styles from "../chat.module.scss";

export default function FileUploadContainer() {
    const createModal = useModal((s) => s.createModal);
    const { user } = useUser();
    const { sendMessage } = chatActions;

    if (!user) return null;

    const onFileChange = async (event: Event) => {
        const files = (event.target as HTMLInputElement).files;

        const uploadedFiles = [];

        if (files && files.length > 0) {
            // TODO: allow multiple files after rewrite is released
            // if (files.length > 5) return createModal(<ErrorModal>Too many files selected, max is 5</ErrorModal>);
            if (files.length > 1) return createModal(<ErrorModal>Only one file can be uploaded at a time</ErrorModal>);

            for (const file of files) {
                switch (true) {
                    case file.size <= MAX_UPLOAD_SIZES.small:
                        uploadedFiles.push(await api.b2.uploadFileSmall(file));
                        break;
                    case user.permissions.includes(PermissionTypeEnum.UPLOAD_FILES_LARGE) && file.size <= MAX_UPLOAD_SIZES.large:
                        uploadedFiles.push(await api.b2.uploadFileLarge(file));
                        break;
                }

                // TODO: properly implement an attachment system similar to discord's, for now this will do so we can get rewrite released.
                // sendMessage(uploadedFiles.map((file) => `${location.origin}/media/uploads${file.data.path}`).join("\n"));
            }
        }
    };

    const handleFileUpload = () => {
        const input = document.createElement("input");

        input.type = "file";
        input.accept = "*/*";
        input.multiple = true;
        input.click();

        input.addEventListener("change", onFileChange);

        input.remove();
    };

    return (
        <div className={styles.inputButton} onClick={handleFileUpload}>
            <i className="fas fa-upload" />
        </div>
    );
}
