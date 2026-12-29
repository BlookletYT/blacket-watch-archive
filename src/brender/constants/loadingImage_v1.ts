import { urlToImage } from "@brender/utils";
import { ASSETS } from "@constants/index";

export const loadingImage = await urlToImage(ASSETS.ICONS.ERROR) as HTMLImageElement;
