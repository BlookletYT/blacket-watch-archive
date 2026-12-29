import { ASSETS } from "@constants/index";

const setCDNUrl = (base: string) => {
    window.constructCDNUrl = (path: string) => `${base}${path}`;
};

window.errorImage = ASSETS.ICONS.ERROR;

setCDNUrl(import.meta.env.VITE_MEDIA_URL);

window.constants = {
    APPLE_DEVICE: /iPad|iPhone|iPod/.test(navigator.userAgent),
    emojis: []
};

const loadFontAwesome = () => {
    document.getElementById("fa")!.innerHTML = `@import url("${window.constructCDNUrl("/font-awesome/css/all.min.css")}")`;
};

loadFontAwesome();

// why we use this is because images load cross-origin without CORS
const probe = new Image();
probe.onerror = () => {
    setCDNUrl(import.meta.env.VITE_MEDIA_BACKUP_URL);
    loadFontAwesome();
};
probe.src = window.constructCDNUrl("/probe.png");

fetch("/data/emojis.json")
    .then((res) => res.json())
    .then((res) => {
        window.constants.emojis = res;
    })
    .catch(() => {
        console.error("Failed to load emojis.");
    });
