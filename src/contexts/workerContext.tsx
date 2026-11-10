"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { WorkerStatus, WorkerStatusClient } from "@/application/worker/workerStatusClient";
import { createWorkerStatusClient } from "@/infrastructure/clients/workerStatusClient";
import { useNotification } from "./notificationContext";

interface WorkerStatusContextProps {
    workerStatus: WorkerStatus;
    updateWorkerStatus: () => void;
}

const INITIAL_STATUS: WorkerStatus = {
    enabled: false,
    running: false,
    available: false,
};

const WorkerStatusContext = createContext<WorkerStatusContextProps | undefined>(undefined);

interface WorkerStatusProviderProps {
    children: ReactNode;
    client?: WorkerStatusClient;
}

const defaultClient = createWorkerStatusClient();

export function WorkerStatusProvider({
    children,
    client = defaultClient,
}: WorkerStatusProviderProps) {
    const [workerStatus, setWorkerStatus] = useState(INITIAL_STATUS);

    // Context
    const { showErrorDialog } = useNotification();

    useEffect(() => {
        client
            .checkStatus()
            .then((response) => setWorkerStatus(response))
            .catch((error) => {
                setWorkerStatus(INITIAL_STATUS);
                showErrorDialog(error.message);
            });
    }, [client, showErrorDialog]);

    const updateWorkerStatus = useCallback(() => {
        client
            .checkStatus()
            .then((response) => setWorkerStatus(response))
            .catch((error) => {
                setWorkerStatus(INITIAL_STATUS);
                showErrorDialog(error.message);
            });
    }, [client, showErrorDialog]);

    return (
        <WorkerStatusContext.Provider value={{ workerStatus, updateWorkerStatus }}>
            {children}
        </WorkerStatusContext.Provider>
    );
}

export function useWorkerStatus(): WorkerStatusContextProps {
    const context = useContext(WorkerStatusContext);
    if (!context) {
        throw new Error("useWorkerStatus must be used within a WorkerStatusProvider");
    }
    return context;
}
