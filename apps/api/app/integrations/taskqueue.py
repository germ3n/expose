"""Task queue interface. Inline (tests), in-process threads (dev), Cloud Tasks (prod)."""
from abc import ABC, abstractmethod
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

from app.config import Settings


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
    """Creates an HTTP task that calls POST {worker_url}/internal/jobs/{id}/run with an OIDC token.

    The worker Cloud Run service requires IAM auth, so only `tasks_service_account` may invoke it.
    The task name is derived from the job id, which makes enqueueing idempotent."""

    def __init__(self, s: Settings):
        from google.cloud import tasks_v2  # type: ignore[import-not-found]

        if not (s.gcp_project and s.gcp_location and s.worker_url and s.tasks_service_account):
            raise RuntimeError("cloud_tasks needs GCP_PROJECT, GCP_LOCATION, WORKER_URL and TASKS_SERVICE_ACCOUNT")
        self._tasks = tasks_v2
        self._client = tasks_v2.CloudTasksClient()
        self._parent = self._client.queue_path(s.gcp_project, s.gcp_location, s.cloud_tasks_queue)
        self._worker_url = s.worker_url.rstrip("/")
        self._service_account = s.tasks_service_account

    def enqueue(self, job_id: str) -> None:
        from google.api_core.exceptions import AlreadyExists  # type: ignore[import-not-found]

        t = self._tasks
        task = t.Task(
            name=f"{self._parent}/tasks/job-{job_id}",
            http_request=t.HttpRequest(
                http_method=t.HttpMethod.POST,
                url=f"{self._worker_url}/internal/jobs/{job_id}/run",
                oidc_token=t.OidcToken(service_account_email=self._service_account, audience=self._worker_url),
            ),
            dispatch_deadline={"seconds": 900},
        )
        try:
            self._client.create_task(parent=self._parent, task=task)
        except AlreadyExists:
            pass


class LazyTaskQueue(TaskQueue):
    """Defers building the queue until the first enqueue. The worker service only runs jobs and has no
    WORKER_URL (a service cannot reference its own URL in Terraform), so it must not validate it at startup."""

    def __init__(self, factory: Callable[[], TaskQueue]):
        self._factory = factory
        self._queue: TaskQueue | None = None

    def enqueue(self, job_id: str) -> None:
        if self._queue is None:
            self._queue = self._factory()
        self._queue.enqueue(job_id)
