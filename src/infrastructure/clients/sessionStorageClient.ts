import { SessionStoragePort } from "@/domain/ports/sessionStorage";

const JWT_STORAGE_KEY = "jwt_token";
const CNC_SESSION_STORAGE_KEY = "cnc_session_id";

export function createSessionStorageClient(): SessionStoragePort {
    return {
        getToken: () => localStorage.getItem(JWT_STORAGE_KEY) || "",
        setToken: (token: string) => {
            localStorage.setItem(JWT_STORAGE_KEY, token);
        },
        getCncSessionId: () => localStorage.getItem(CNC_SESSION_STORAGE_KEY),
        setCncSessionId: (sessionId: string | null) => {
            if (sessionId === null) {
                localStorage.removeItem(CNC_SESSION_STORAGE_KEY);
                return;
            }

            localStorage.setItem(CNC_SESSION_STORAGE_KEY, sessionId);
        },
    };
}
