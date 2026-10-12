import asyncio
import time
import logging
from typing import Callable, Any, Optional, Dict
from dataclasses import dataclass, field
from app.config.settings import settings

logger = logging.getLogger(__name__)


@dataclass(order=True)
class QueueJob:
    priority: int  # 0 = High (Moderation), 10 = Normal (Transcription)
    job_id: str = field(compare=False)
    created_at: float = field(compare=False, default_factory=time.time)
    audio_timestamp: float = field(compare=False, default_factory=time.time)
    fn: Callable = field(compare=False, default=None)
    args: tuple = field(compare=False, default_factory=tuple)
    kwargs: dict = field(compare=False, default_factory=dict)
    callback: Optional[Callable[[Any, float], Any]] = field(compare=False, default=None)


class PriorityJobManager:
    """
    Dedicated priority job manager for streaming ML tasks in GD Arena.
    - Ensures High-Priority Moderation jobs execute without being blocked behind Normal Transcription jobs.
    - Enforces bounded queues with explicit overload behavior.
    - Executes synchronous model inference in thread pools (never blocking the FastAPI event loop).
    - Measures audio-to-moderation latency and audio-to-transcript latency separately.
    """

    def __init__(
        self,
        max_moderation_queue_size: Optional[int] = None,
        max_transcription_queue_size: Optional[int] = None,
        max_concurrent_moderations: Optional[int] = None,
        max_concurrent_transcriptions: Optional[int] = None
    ):
        self.max_moderation_queue_size = (
            max_moderation_queue_size or getattr(settings, "MAX_MODERATION_QUEUE_SIZE", 100)
        )
        self.max_transcription_queue_size = (
            max_transcription_queue_size or getattr(settings, "MAX_TRANSCRIPTION_QUEUE_SIZE", 50)
        )
        self.max_concurrent_moderations = (
            max_concurrent_moderations or getattr(settings, "MAX_CONCURRENT_MODERATIONS", 4)
        )
        self.max_concurrent_transcriptions = (
            max_concurrent_transcriptions or getattr(settings, "MAX_CONCURRENT_TRANSCRIPTIONS", 2)
        )

        self.moderation_semaphore = asyncio.Semaphore(self.max_concurrent_moderations)
        self.transcription_semaphore = asyncio.Semaphore(self.max_concurrent_transcriptions)

        self.moderation_queue: asyncio.Queue[QueueJob] = asyncio.Queue(maxsize=self.max_moderation_queue_size)
        self.transcription_queue: asyncio.Queue[QueueJob] = asyncio.Queue(maxsize=self.max_transcription_queue_size)

        self.overload_stats = {
            "moderation_dropped": 0,
            "transcription_dropped": 0
        }

        self.latency_metrics = {
            "total_moderation_jobs": 0,
            "total_transcription_jobs": 0,
            "avg_audio_to_moderation_latency_ms": 0.0,
            "avg_audio_to_transcript_latency_ms": 0.0,
            "last_moderation_latency_ms": 0.0,
            "last_transcription_latency_ms": 0.0
        }

        self._running = False
        self._workers: list[asyncio.Task] = []

    def start_workers(self):
        """Starts worker tasks for processing jobs."""
        if self._running:
            return

        self._running = True
        # Spawn dedicated moderation workers (High priority)
        for i in range(self.max_concurrent_moderations):
            task = asyncio.create_task(self._moderation_worker(i))
            self._workers.append(task)

        # Spawn dedicated transcription workers (Normal priority)
        for i in range(self.max_concurrent_transcriptions):
            task = asyncio.create_task(self._transcription_worker(i))
            self._workers.append(task)

        print(f"PriorityJobManager started: {self.max_concurrent_moderations} moderation workers, "
              f"{self.max_concurrent_transcriptions} transcription workers.")

    async def submit_moderation_job(
        self,
        job_id: str,
        audio_timestamp: float,
        fn: Callable,
        *args,
        callback: Optional[Callable[[Any, float], Any]] = None,
        **kwargs
    ) -> bool:
        """Submits a high-priority moderation task."""
        self.start_workers()

        job = QueueJob(
            priority=0,
            job_id=job_id,
            audio_timestamp=audio_timestamp,
            fn=fn,
            args=args,
            kwargs=kwargs,
            callback=callback
        )

        try:
            self.moderation_queue.put_nowait(job)
            return True
        except asyncio.QueueFull:
            # Explicit Overload Behavior: Drop oldest to prioritize freshest audio window
            self.overload_stats["moderation_dropped"] += 1
            logger.warning(f"Moderation queue full ({self.max_moderation_queue_size})! Dropping oldest job.")
            try:
                _ = self.moderation_queue.get_nowait()
                self.moderation_queue.put_nowait(job)
                return True
            except Exception:
                return False

    async def submit_transcription_job(
        self,
        job_id: str,
        audio_timestamp: float,
        fn: Callable,
        *args,
        callback: Optional[Callable[[Any, float], Any]] = None,
        **kwargs
    ) -> bool:
        """Submits a normal transcription task."""
        self.start_workers()

        job = QueueJob(
            priority=10,
            job_id=job_id,
            audio_timestamp=audio_timestamp,
            fn=fn,
            args=args,
            kwargs=kwargs,
            callback=callback
        )

        try:
            self.transcription_queue.put_nowait(job)
            return True
        except asyncio.QueueFull:
            self.overload_stats["transcription_dropped"] += 1
            logger.warning(f"Transcription queue full ({self.max_transcription_queue_size})! Job rejected.")
            return False

    async def _moderation_worker(self, worker_id: int):
        while self._running:
            try:
                job = await self.moderation_queue.get()
                async with self.moderation_semaphore:
                    t_start = time.time()
                    try:
                        if asyncio.iscoroutinefunction(job.fn):
                            result = await job.fn(*job.args, **job.kwargs)
                        else:
                            result = await asyncio.to_thread(job.fn, *job.args, **job.kwargs)
                    except Exception as e:
                        logger.error(f"Moderation worker {worker_id} error: {e}")
                        result = None

                    now = time.time()
                    latency_ms = round((now - job.audio_timestamp) * 1000, 2)

                    # Update latency metrics
                    n = self.latency_metrics["total_moderation_jobs"]
                    old_avg = self.latency_metrics["avg_audio_to_moderation_latency_ms"]
                    self.latency_metrics["avg_audio_to_moderation_latency_ms"] = round(
                        (old_avg * n + latency_ms) / (n + 1), 2
                    )
                    self.latency_metrics["total_moderation_jobs"] += 1
                    self.latency_metrics["last_moderation_latency_ms"] = latency_ms

                    if job.callback:
                        try:
                            if asyncio.iscoroutinefunction(job.callback):
                                await job.callback(result, latency_ms)
                            else:
                                job.callback(result, latency_ms)
                        except Exception as cb_err:
                            logger.error(f"Moderation callback error: {cb_err}")

                self.moderation_queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Moderation worker loop error: {e}")

    async def _transcription_worker(self, worker_id: int):
        while self._running:
            try:
                job = await self.transcription_queue.get()
                async with self.transcription_semaphore:
                    try:
                        if asyncio.iscoroutinefunction(job.fn):
                            result = await job.fn(*job.args, **job.kwargs)
                        else:
                            result = await asyncio.to_thread(job.fn, *job.args, **job.kwargs)
                    except Exception as e:
                        logger.error(f"Transcription worker {worker_id} error: {e}")
                        result = None

                    now = time.time()
                    latency_ms = round((now - job.audio_timestamp) * 1000, 2)

                    # Update latency metrics
                    n = self.latency_metrics["total_transcription_jobs"]
                    old_avg = self.latency_metrics["avg_audio_to_transcript_latency_ms"]
                    self.latency_metrics["avg_audio_to_transcript_latency_ms"] = round(
                        (old_avg * n + latency_ms) / (n + 1), 2
                    )
                    self.latency_metrics["total_transcription_jobs"] += 1
                    self.latency_metrics["last_transcription_latency_ms"] = latency_ms

                    if job.callback:
                        try:
                            if asyncio.iscoroutinefunction(job.callback):
                                await job.callback(result, latency_ms)
                            else:
                                job.callback(result, latency_ms)
                        except Exception as cb_err:
                            logger.error(f"Transcription callback error: {cb_err}")

                self.transcription_queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Transcription worker loop error: {e}")

    async def flush_all(self, timeout: float = 10.0):
        """Flushes remaining jobs in both queues (used by GD-end API)."""
        t0 = time.time()
        while (not self.moderation_queue.empty() or not self.transcription_queue.empty()):
            if time.time() - t0 > timeout:
                logger.warning(f"Flush timed out after {timeout} seconds.")
                break
            await asyncio.sleep(0.05)

    def stop(self):
        """Cancels all background workers."""
        self._running = False
        for task in self._workers:
            task.cancel()
        self._workers.clear()


_manager_instance = None

def get_job_manager() -> PriorityJobManager:
    global _manager_instance
    if _manager_instance is None:
        _manager_instance = PriorityJobManager()
    return _manager_instance
