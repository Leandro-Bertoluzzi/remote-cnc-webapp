import { Button } from "flowbite-react";
import { TbPlug, TbPlugX } from "react-icons/tb";
import { useAppClients } from "@/contexts/appClientsContext";
import { useConnection } from "@/contexts/connectionContext";
import { useNotification } from "@/contexts/notificationContext";
import { useState } from "react";
import { useWorkerStatus } from "@/contexts/workerContext";

export default function ConnectButton() {
    const [waiting, setWaiting] = useState<boolean>(false);

    // Context
    const { showErrorDialog } = useNotification();
    const { workerStatus } = useWorkerStatus();
    const { isConnected, sessionId, setSession, clearSession } = useConnection();
    const { controllerClient } = useAppClients();

    // Handlers
    const handleConnect = () => {
        setWaiting(true);

        if (isConnected && sessionId) {
            controllerClient
                .releaseSession(sessionId)
                .then(() => {
                    clearSession();
                })
                .catch((error) => showErrorDialog(error.message))
                .finally(() => setWaiting(false));
            return;
        }

        controllerClient
            .acquireSession()
            .then((session) => {
                setSession(session.session_id);
            })
            .catch((error) => showErrorDialog(error.message))
            .finally(() => setWaiting(false));
    };

    return (
        <Button
            color={isConnected ? "failure" : "success"}
            disabled={waiting || !workerStatus.available}
            onClick={handleConnect}
            size="md"
        >
            <span className="flex items-center gap-2">
                {isConnected ? (
                    <>
                        Disconnect <TbPlugX />
                    </>
                ) : (
                    <>
                        Connect <TbPlug />
                    </>
                )}
            </span>
        </Button>
    );
}
