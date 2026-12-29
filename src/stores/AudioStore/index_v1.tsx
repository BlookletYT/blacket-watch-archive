import { create } from "zustand";
import * as Tone from "tone";

import { localStorage } from "@functions/core/localStorage";
import { lerp } from "@functions/core/mathematics";

import { AudioStore, Sound, DefinedSound, AudioChannel } from "./audioStore.d";

export const useAudio = create<AudioStore>((set, get) => {
    const sounds: Sound[] = [];

    const channels = Object.fromEntries(
        Object.values(AudioChannel).map((channel) => [channel, new Tone.Volume(0).toDestination()])
    ) as Record<AudioChannel, Tone.Volume>;

    for (const channel of Object.values(AudioChannel)) {
        channels[channel].volume.value = localStorage.get(`sound:volume:${channel}`);
        channels[channel].mute = localStorage.get(`sound:muted:${channel}`);
    }

    return {
        sounds,

        getSound: async (id: string) => {
            const sound = get().sounds.find((s) => s.id === id);
            return sound?.player;
        },

        playSound: async (id: string) => {
            const sound = get().sounds.find((s) => s.id === id);
            if (!sound) return;

            await Tone.start();

            if (sound.randomPitch) sound.player.playbackRate = lerp(...sound.randomPitch, Math.random());
            sound.player.start();
        },

        playSounds: async (ids: string[]) => {
            await Promise.all(ids.map((id) => get().playSound(id)));
        },

        stopSound: async (id: string) => {
            const sound = await get().getSound(id);
            if (!sound) return;

            sound.stop();
        },

        stopSounds: async (ids: string[]) => {
            await Promise.all(ids.map((id) => get().stopSound(id)));
        },

        stopAllSounds: async () => {
            await Promise.all(get().sounds.map((sound) => sound.player.stop()));
        },

        setChannelVolume: (channel: AudioChannel, volume: number) => {
            channels[channel].volume.value = volume;
            localStorage.set(`sound:volume:${channel}`, volume);
        },

        setChannelMuted: (channel: AudioChannel, muted: boolean) => {
            channels[channel].mute = muted;
            localStorage.set(`sound:muted:${channel}`, muted);
        },

        defineSounds: async (definedSounds: DefinedSound[]) => {
            const currentSounds = get().sounds;

            const newSounds = await Promise.all(
                definedSounds.map(async (definedSound): Promise<Sound | null> => {
                    if (currentSounds.find((s) => s.id === definedSound.id)) return null;

                    const channel = definedSound.options?.channel ?? AudioChannel.SOUND;

                    const { fallbackUrl } = definedSound;
                    const preload = definedSound.options?.preload ?? false;

                    const player = new Tone.Player({
                        url: definedSound.url,
                        loop: definedSound.options?.loop ?? false,
                        volume: definedSound.options?.volume ?? 0,
                        fadeIn: definedSound.options?.fadeIn ?? 0,
                        onerror: () => {
                            if (fallbackUrl && !preload) player.load(fallbackUrl).catch(() => { });
                        }
                    }).connect(channels[channel]);

                    if (preload) {
                        try {
                            await player.load(definedSound.url);
                        } catch (error) {
                            if (!fallbackUrl) throw error;

                            await player.load(fallbackUrl);
                        }
                    }

                    return { id: definedSound.id, player, channel, randomPitch: definedSound.options?.randomPitch };
                })
            );

            set((s) => ({
                sounds: [
                    ...s.sounds,
                    ...newSounds.filter((s): s is Sound => s !== null)
                ]
            }));
        },

        setVolume: async (id: string, volume: number) => {
            const sound = get().sounds.find((s) => s.id === id);
            if (!sound) return;

            sound.player.volume.value = volume;
        }
    };
});
