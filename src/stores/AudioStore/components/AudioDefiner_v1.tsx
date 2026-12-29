import { useEffect } from "react";
import { gainToDb } from "tone";
import { useAudio } from "@stores/AudioStore/index";
import { AudioChannel } from "@stores/AudioStore/audioStore.d";
import { ASSETS } from "@constants/index";

export default function AudioDefiner() {
    const defineSounds = useAudio((s) => s.defineSounds);

    useEffect(() => {
        defineSounds([

            { id: "angelic-chords", url: ASSETS.AUDIO.ANGELIC_CHORDS, options: { channel: AudioChannel.SOUND } },
            { id: "cha-ching", url: ASSETS.AUDIO.CHA_CHING, options: { channel: AudioChannel.SOUND } },
            { id: "party-popper", url: ASSETS.AUDIO.PARTY_POPPER, options: { channel: AudioChannel.SOUND } },
            { id: "token-shower", url: ASSETS.AUDIO.TOKEN_SHOWER, options: { channel: AudioChannel.SOUND } },
            { id: "bass-drop", url: ASSETS.AUDIO.BASS_DROP, options: { channel: AudioChannel.SOUND } },

            {
                id: "error", url: ASSETS.AUDIO.ERROR,
                options: { preload: true, channel: AudioChannel.SOUND }
            },
            {
                id: "notification", url: ASSETS.AUDIO.NOTIFICATION,
                options: { preload: true, channel: AudioChannel.SOUND }
            },
            {
                id: "mention", url: ASSETS.AUDIO.MENTION,
                options: { preload: true, channel: AudioChannel.SOUND }
            },
            {
                id: "modal-open", url: ASSETS.AUDIO.MODAL_OPEN,
                options: { preload: true, channel: AudioChannel.SOUND }
            },
            {
                id: "modal-close", url: ASSETS.AUDIO.MODAL_CLOSE,
                options: { preload: true, channel: AudioChannel.SOUND }
            },
            {
                id: "tick", url: ASSETS.AUDIO.TICK,
                options: { preload: true, volume: gainToDb(0.1), channel: AudioChannel.SOUND, randomPitch: [0.98, 1.02] }
            }

        ]);
    }, [defineSounds]);

    return null;
}
