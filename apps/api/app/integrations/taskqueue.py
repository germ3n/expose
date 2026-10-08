"""Task queue interface. Inline (tests), in-process threads (dev), Cloud Tasks (prod stub)."""
from abc import ABC, abstractmethod
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor


class TaskQueue(ABC):
    @abstractmethod
    def enqueue(self, job_id: str) -> None: ...


class InlineTaskQueue(TaskQueue):
    def __init__(self, runner: Callable[[str], None]):
        self.runner = runner

    def enqueue(self, job_id: str) -> None:
        self.runner(job_id)


class ThreadTaskQueue(TaskQueue):
    def __init__(self, runner: Callable[[str], None], workers: int = 4):
        self.runner = runner
        self.pool = ThreadPoolExecutor(max_workers=workers, thread_name_prefix="jobs")

    def enqueue(self, job_id: str) -> None:
        self.pool.submit(self.runner, job_id)


class CloudTasksQueue(TaskQueue):
    """Stub: would create an HTTP task targeting the worker service (POST /internal/jobs/{id}/run)."""

    def enqueue(self, job_id: str) -> None:
        raise NotImplementedError("Cloud Tasks queue is not implemented yet; use TASK_QUEUE=thread")
