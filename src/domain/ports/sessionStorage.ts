export interface SessionStoragePort {
    getToken: () => string;
    setToken: (token: string) => void;
    getCncSessionId: () => string | null;
    setCncSessionId: (sessionId: string | null) => void;
}
