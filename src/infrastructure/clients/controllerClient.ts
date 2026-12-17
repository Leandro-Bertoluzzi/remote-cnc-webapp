import {
    ControllerClient,
    ControllerActionResponse,
    JogPayload,
    PauseStateResponse,
    SessionRenewResponse,
    SessionResponse,
} from "@/application/controller/controllerClient";
import GrblMessage from "@/types/GrblMessage";
import GrblStatus from "@/types/GrblStatus";
import { createApiClient } from "@/infrastructure/clients/apiClient";
import { createSessionStorageClient } from "@/infrastructure/clients/sessionStorageClient";

const CHANNEL_STATUS = "grbl:status";
const CHANNEL_MESSAGES = "grbl:messages";

const sessionStorageClient = createSessionStorageClient();
const apiClient = createApiClient(sessionStorageClient);

function buildSessionHeaders(sessionId: string): HeadersInit {
    return {
        "X-CNC-Session": sessionId,
    };
}

export function createControllerClient(): ControllerClient {
    let isPaused = false;

    return {
        subscribeStatus: (onStatus: (status: GrblStatus) => void) => {
            const es = apiClient.stream(CHANNEL_STATUS);

            es.onopen = () => console.log(">>> Connection opened!");
            es.onerror = (e) => console.log("ERROR!", e);
            es.addEventListener(CHANNEL_STATUS, (event) => {
                if (event.data) {
                    onStatus(JSON.parse(event.data));
                }
            });

            return () => es.close();
        },

        subscribeMessages: (onMessage: (message: GrblMessage) => void) => {
            const es = apiClient.stream(CHANNEL_MESSAGES);

            es.onopen = () => console.log(">>> Connection opened!");
            es.onerror = (e) => console.log("ERROR!", e);
            es.addEventListener(CHANNEL_MESSAGES, (event) => {
                if (event.data) {
                    onMessage(JSON.parse(event.data));
                }
            });

            return () => es.close();
        },

        acquireSession: async () => {
            const response = (await apiClient.request("cnc/session", "POST", {
                body: { client_type: "web" },
                json: true,
            })) as SessionResponse;

            sessionStorageClient.setCncSessionId(response.session_id);
            isPaused = false;
            return response;
        },

        getSession: async () => {
            const sessionId = sessionStorageClient.getCncSessionId();
            if (!sessionId) {
                return null;
            }

            try {
                const activeSession = (await apiClient.request(
                    "cnc/session",
                    "GET"
                )) as SessionResponse;
                if (!activeSession || !activeSession.session_id) {
                    sessionStorageClient.setCncSessionId(null);
                    return null;
                }

                return activeSession;
            } catch {
                sessionStorageClient.setCncSessionId(null);
                return null;
            }
        },

        renewSession: async (sessionId: string) => {
            const response = (await apiClient.request("cnc/session/renew", "PUT", {
                headers: buildSessionHeaders(sessionId),
            })) as SessionRenewResponse;

            if (response.renewed) {
                sessionStorageClient.setCncSessionId(sessionId);
            }

            return response;
        },

        releaseSession: async (sessionId: string) => {
            await apiClient.request("cnc/session", "DELETE", {
                headers: buildSessionHeaders(sessionId),
            });

            sessionStorageClient.setCncSessionId(null);
            isPaused = false;
        },

        sendCommand: (command: string, sessionId: string) =>
            apiClient.request("cnc/command", "POST", {
                body: { command },
                json: true,
                headers: buildSessionHeaders(sessionId),
            }) as Promise<ControllerActionResponse>,

        jog: (payload: JogPayload, sessionId: string) =>
            apiClient.request("cnc/jog", "POST", {
                body: payload,
                json: true,
                headers: buildSessionHeaders(sessionId),
            }) as Promise<ControllerActionResponse>,

        togglePause: async (sessionId: string) => {
            const action = isPaused ? "resume" : "pause";
            const response = (await apiClient.request("cnc/realtime", "POST", {
                body: { action },
                json: true,
                headers: buildSessionHeaders(sessionId),
            })) as { success: string };

            if (response.success) {
                isPaused = !isPaused;
            }

            return { paused: isPaused } as PauseStateResponse;
        },

        getToolName: async (toolIndex: number) => {
            return (await apiClient.request(`tools/${toolIndex}`, "GET")) as { name: string };
        },
    };
}
