import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { io } from "socket.io-client";
import { isDev } from "@functions/core/isDev";
import { localStorage } from "@functions/core/localStorage";
import { SocketMessageType } from "@blacket/types";

import { SocketStore } from "./socketStore.d";

export const useSocket = create<SocketStore>()(
    subscribeWithSelector((set, get) => {
        const pingingRef = { current: true };
        const last10LatencyRef = { current: [] as number[] };
        const latencyRef = { current: 0 };

        return {
            socket: null,
            connected: false,

            getLatency: () => latencyRef.current,

            initializeSocket: () => {
                const oldSocket = get().socket;
                if (oldSocket?.connected) return;

                if (oldSocket) {
                    oldSocket.disconnect();
                    oldSocket.removeAllListeners();
                }

                const socket = io(`${location.protocol}//${location.host}`, {
                    path: "/gateway",
                    auth: { token: localStorage.get("token") },
                    transports: ["websocket"]
                });

                pingingRef.current = true;
                last10LatencyRef.current = [];

                socket.on("connect", () => {
                    set({ connected: true });

                    const sid = socket.id!;

                    const pingLoop = () => {
                        if (!pingingRef.current || socket.id !== sid) return;

                        const start = Date.now();

                        socket.emit(SocketMessageType.PING);
                        socket.once(SocketMessageType.PONG, () => {
                            const latency = Date.now() - start;
                            last10LatencyRef.current.push(latency);

                            if (last10LatencyRef.current.length > 10) {
                                last10LatencyRef.current.shift();
                            }

                            const average = last10LatencyRef.current.length < 10
                                ? Math.min(...last10LatencyRef.current)
                                : last10LatencyRef.current.reduce((a, b) => a + b, 0) / last10LatencyRef.current.length;

                            latencyRef.current = Math.round(average);

                            setTimeout(pingLoop, 1000);
                        });
                    };

                    pingLoop();

                    console.info("[Blacket] Connected to WebSocket server.");
                });

                socket.on("disconnect", () => {
                    set({ connected: false });

                    console.info("[Blacket] Disconnected from WebSocket server.");

                    if (localStorage.get("token")) {
                        console.info("[Blacket] Reconnecting to WebSocket server...");

                        setTimeout(() => get().initializeSocket(), 1000);
                    }

                    pingingRef.current = false;
                });

                if (isDev()) {
                    socket.onAny((event: string, data: object) => {
                        if (event !== SocketMessageType.PING && event !== SocketMessageType.PONG) {
                            console.log({ event, data });
                        }
                    });

                    window.socket = socket;
                }

                set({ socket });
            },

            disconnectSocket: () => {
                const socket = get().socket;
                if (!socket) return;

                socket.removeAllListeners();
                socket.disconnect();

                set({ socket: null, connected: false });
            },

            forceLatencyUpdate: () => {
                set({ latency: latencyRef.current });
            }
        };
    })
);

export const useSocketLatency = () => {
    const latency = useSocket((s) => s.latency);
    const getLatency = useSocket((s) => s.getLatency);
    const forceUpdate = useSocket((s) => s.forceLatencyUpdate);

    return {
        latency: latency || getLatency(),
        forceUpdate
    };
};

export const useSocketConnection = () => {
    const connected = useSocket((state) => state.connected);
    const socket = useSocket((state) => state.socket);

    return { connected, socket };
};

export const useSocketInstance = () => useSocket((state) => state.socket);
