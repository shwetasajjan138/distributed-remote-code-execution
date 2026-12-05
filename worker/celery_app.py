import os
from celery import Celery

broker_url = os.getenv("CELERY_BROKER_URL", "amqp://guest:guest@rabbitmq:5672//")
result_backend = os.getenv("CELERY_RESULT_BACKEND", "rpc://")

app = Celery("judge_worker", broker=broker_url, backend=result_backend)

app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    # Worker QoS: Prefetch 1 task at a time per worker process for fair distribution
    worker_prefetch_multiplier=1,
    task_acks_late=True, # Acknowledge message AFTER task completion (guarantees requeue on crash)
    task_reject_on_worker_lost=True, # Requeue task if worker process is killed mid-execution
    # Phase 11: Priority Queues Configuration (RabbitMQ x-max-priority)
    # Higher priority tasks (10=Contest) are dequeued before lower priority ones (1=Low, 5=Practice).
    # Anti-starvation strategy: Combined with API rate-limiting per user (5 req/30s) so high-priority
    # submitters cannot flood the queue, guaranteeing low-priority tasks are serviced in wait-queue gaps.
    task_queue_max_priority=10,
    task_default_priority=5,
    task_routes={
        "tasks.evaluate_submission": {"queue": "submissions"}
    }
)
