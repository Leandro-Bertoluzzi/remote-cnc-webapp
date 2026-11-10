"use client";

import CancelTaskForm from "@/components/forms/cancelTaskForm";
import CardsList from "@/components/containers/cardsList";
import ConfirmDialog from "@/components/dialogs/confirmDialog";
import EmptyCard from "@/components/cards/emptyCard";
import Task from "@/types/Task";
import TaskCard from "@/components/cards/taskCard";
import TasksFilter from "@/components/discrete/tasksFilter";
import TaskForm from "@/components/forms/taskForm";
import { useNotification } from "@/contexts/notificationContext";
import { useState, useEffect } from "react";
import { useItems } from "@/contexts/itemsContext";
import { useConnection } from "@/contexts/connectionContext";
import { TASK_APPROVED_STATUS, TASK_INITIAL_STATUS } from "@/components/cards/taskCard";
import withAuthentication from "@/components/wrappers/withAuthentication";
import { useAppClients } from "@/contexts/appClientsContext";

const DEFAULT_TASK_TYPES = ["pending_approval", "on_hold", "in_progress"];

function TasksView() {
    // Hooks for state variables
    const [taskTypes, setTaskTypes] = useState<string[]>(DEFAULT_TASK_TYPES);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);

    const [modalState, setModalState] = useState({
        create: false,
        update: false,
        cancel: false,
        confirmation: false,
    });

    const [confirmDialogInfo, setConfirmDialogInfo] = useState({
        title: "",
        text: "",
        onConfirm: () => {
            return;
        },
    });

    // Context
    const { showErrorDialog, showNotification } = useNotification();
    const { tasks, fetchTasks } = useItems();
    const { sessionId } = useConnection();
    const { taskClient, controllerClient } = useAppClients();

    // Event handlers
    const toggleModal = (
        modalType: keyof typeof modalState,
        show: boolean,
        task: Task | null = null
    ) => {
        setModalState((prevState) => ({
            ...prevState,
            [modalType]: show,
        }));
        setSelectedTask(task);
    };

    const setConfirmationDialog = (title: string, text: string, action: () => void, task: Task) => {
        setConfirmDialogInfo({ title, text, onConfirm: action });
        toggleModal("confirmation", true, task);
    };

    const onConfirm = () => {
        confirmDialogInfo.onConfirm();
        toggleModal("confirmation", false);
    };

    // API requests
    const removeTask = (task: Task) => {
        taskClient
            .removeTask(task.id)
            .then((response) => {
                showNotification(response.success);
                fetchTasks();
            })
            .catch((err) => showErrorDialog(err.message));
    };

    const runTask = (task: Task) => {
        taskClient
            .runTask(task.id)
            .then((response) => {
                showNotification(response.success);
                fetchTasks();
            })
            .catch((err) => showErrorDialog(err.message));
    };

    const updateTaskStatus = (status: string, task: Task) => {
        const data = { status };
        taskClient
            .updateTaskStatus(task.id, data)
            .then((response) => {
                showNotification(response.success);
                fetchTasks();
            })
            .catch((err) => showErrorDialog(err.message));
    };

    const approveTask = (task: Task) => {
        updateTaskStatus(TASK_APPROVED_STATUS, task);
    };

    const restoreTask = (task: Task) => {
        updateTaskStatus(TASK_INITIAL_STATUS, task);
    };

    const togglePausedTask = () => {
        if (!sessionId) {
            showErrorDialog("Debe iniciar una sesión CNC");
            return;
        }

        controllerClient.togglePause(sessionId).catch((err) => showErrorDialog(err.message));
    };

    useEffect(() => {
        fetchTasks(true);
    }, [fetchTasks]);

    // Methods
    const updateTaskStatusList = (status: string, add: boolean) => {
        setTaskTypes((prevStatuses) => {
            if (add) {
                return prevStatuses.includes(status) ? prevStatuses : [...prevStatuses, status];
            } else {
                return prevStatuses.filter((s) => s !== status);
            }
        });
    };

    const taskInfo = selectedTask ? { taskInfo: selectedTask } : {};

    return (
        <>
            <CardsList
                title="Tareas"
                addItemBtnText="Crear tarea"
                addItemBtnAction={() => toggleModal("create", true)}
                showAddItemBtn
            >
                {tasks.length === 0 ? (
                    <EmptyCard itemName="tareas programadas" />
                ) : (
                    <>
                        <TasksFilter
                            filterStatus={taskTypes}
                            updateTaskStatusList={updateTaskStatusList}
                        />
                        {tasks.map((task) => (
                            <TaskCard
                                key={task.id}
                                task={task}
                                show={taskTypes.includes(task.status)}
                                onEdit={() => toggleModal("update", true, task)}
                                onCancel={() => toggleModal("cancel", true, task)}
                                onRemove={() =>
                                    setConfirmationDialog(
                                        "Eliminar tarea",
                                        "¿Está seguro de que desea eliminar la tarea? Esta acción no puede deshacerse",
                                        () => removeTask(task),
                                        task
                                    )
                                }
                                onApprove={() =>
                                    setConfirmationDialog(
                                        "Aprobar tarea",
                                        "¿Está seguro de que desea aprobar la tarea?",
                                        () => approveTask(task),
                                        task
                                    )
                                }
                                onRestore={() =>
                                    setConfirmationDialog(
                                        "Restaurar tarea",
                                        "¿Realmente desea restaurar la tarea? Esto la devolverá al estado inicial, pendiente de aprobación",
                                        () => restoreTask(task),
                                        task
                                    )
                                }
                                onRun={() =>
                                    setConfirmationDialog(
                                        "Ejecutar tarea",
                                        "¿Desea ejecutar la tarea ahora?",
                                        () => runTask(task),
                                        task
                                    )
                                }
                                onPause={() => togglePausedTask()}
                                onRetry={() => toggleModal("create", true, task)}
                            />
                        ))}
                    </>
                )}
            </CardsList>
            {(modalState.create || modalState.update) && (
                <TaskForm
                    exitAction={() => toggleModal(modalState.create ? "create" : "update", false)}
                    create={modalState.create}
                    {...taskInfo}
                />
            )}
            {modalState.confirmation && selectedTask && (
                <ConfirmDialog
                    title={confirmDialogInfo.title}
                    text={confirmDialogInfo.text}
                    confirmText="Aceptar"
                    onAccept={onConfirm}
                    onCancel={() => toggleModal("confirmation", false)}
                />
            )}
            {modalState.cancel && selectedTask && (
                <CancelTaskForm
                    exitAction={() => toggleModal("cancel", false)}
                    taskInfo={selectedTask}
                />
            )}
        </>
    );
}

export default withAuthentication(TasksView);
