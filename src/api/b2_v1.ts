import { endpoints } from "./endpoints";

const uploadFile = async (createUpload: typeof endpoints.b2.uploadFileSmall, file: File) => {
    const upload = await createUpload({ filename: file.name, mimetype: file.type, size: String(file.size) });

    const uploaded = await fetch(upload.url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file
    });
    if (!uploaded.ok) throw new Error("upload failed");

    return endpoints.b2.verifyFile({ uploadId: upload.uploadId });
};

export const b2 = {
    ...endpoints.b2,

    uploadFileSmall: (file: File) => uploadFile(endpoints.b2.uploadFileSmall, file),
    uploadFileLarge: (file: File) => uploadFile(endpoints.b2.uploadFileLarge, file)
};
