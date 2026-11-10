import GrblStatus from "@/types/GrblStatus";
import GrblMessage from "@/types/GrblMessage";

export interface ControllerActionResponse {
    success: string;
}

export interface SessionResponse {
    session_id: string;
    user_id: number;
    client_type: string;
    created_at: number;
}

export interface SessionRenewResponse {
    renewed: boolean;
}

export interface PauseStateResponse {
    paused: boolean;
}

export interface JogPayload {
    x: number;
    y: number;
    z: number;
    feedrate: number;
    units: string;
    mode: string;
}

export interface ControllerClient {
    subscribeStatus: (channel: string, onStatus: (status: GrblStatus) => void) => () => void;
    subscribeMessages: (channel: string, onMessage: (message: GrblMessage) => void) => () => void;
    acquireSession: () => Promise<SessionResponse>;
    getSession: () => Promise<SessionResponse | null>;
    renewSession: (sessionId: string) => Promise<SessionRenewResponse>;
    releaseSession: (sessionId: string) => Promise<void>;
    sendCommand: (command: string, sessionId: string) => Promise<ControllerActionResponse>;
    jog: (payload: JogPayload, sessionId: string) => Promise<ControllerActionResponse>;
    togglePause: (sessionId: string) => Promise<PauseStateResponse>;
    getToolName: (toolIndex: number) => Promise<{ name: string }>;
}
