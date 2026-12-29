import { useNavigate } from "react-router-dom";
import { useLoading } from "@stores/LoadingStore/index";
import { useUser } from "@stores/UserStore/index";
import { useModal } from "@stores/ModalStore/index";
import { api } from "@api/index";

import { PermissionType } from "@blacket/types";

export function useCosmeticUpload(permission: PermissionType, setCosmetic: (dto: { uploadId: number; }) => Promise<unknown>) {
    const { user } = useUser();

    const setLoading = useLoading((s) => s.setLoading);
    const closeModal = useModal((s) => s.closeModal);

    const navigate = useNavigate();

    const onFileSelect = (file: File) => {
        setLoading(true);

        api.b2.uploadFileSmall(file)
            .then((upload) => {
                setCosmetic({ uploadId: upload.id })
                    .finally(() => setLoading(false));
            })
            .catch(() => setLoading(false));
    };

    return () => {
        if (!user.hasPermission(permission)) return closeModal(), navigate("/store");

        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".png, .jpg, .jpeg, .gif, .webp";
        input.onchange = () => {
            if (!input.files) return;

            onFileSelect(input.files[0]);
        };

        input.click();
    };
}
