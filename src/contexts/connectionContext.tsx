"use client";

import { createContext, ReactNode, useContext, useMemo, useState, useCallback } from "react";

interface ConnectionContextProps {
    setSession: (sessionId: string | null) => void;
    clearSession: () => void;
    isConnected: boolean;
    sessionId: string | null;
}

const ConnectionContext = createContext<ConnectionContextProps | undefined>(undefined);

export function ConnectionProvider({ children }: { children: ReactNode }) {
    const [sessionId, setSessionId] = useState<string | null>(null);

    const setSession = useCallback((nextSessionId: string | null) => {
        setSessionId(nextSessionId);
    }, []);

    const clearSession = useCallback(() => {
        setSessionId(null);
    }, []);

    const isConnected = useMemo(() => Boolean(sessionId), [sessionId]);

    return (
        <ConnectionContext.Provider
            value={{
                setSession,
                clearSession,
                isConnected,
                sessionId,
            }}
        >
            {children}
        </ConnectionContext.Provider>
    );
}

export function useConnection(): ConnectionContextProps {
    const context = useContext(ConnectionContext);
    if (!context) {
        throw new Error("useConnection must be used within a ConnectionProvider");
    }
    return context;
}
