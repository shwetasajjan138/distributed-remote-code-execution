# Academic Viva Voce Defense Guide & Q&A
## Distributed Remote Code Execution System

---

### Key Viva Questions & Bulletproof Answers

#### Q1: Why use asynchronous messaging (RabbitMQ + Celery) instead of executing code directly inside the API request handler?
> **Answer:** Executing user untrusted code synchronously inside the HTTP handler blocks thread workers, creates vulnerability to Denial of Service (DoS) attacks, and causes HTTP request timeouts for heavy algorithms. RabbitMQ provides non-blocking 202 Accepted ingestion, smooth backpressure buffering, priority queuing (`x-max-priority: 10`), and horizontal worker scalability.

#### Q2: How do you prevent untrusted user submissions from hacking or crashing the host server?
> **Answer:** We enforce a 3-layer Defense-in-Depth security model:
> 1. **Static AST Analysis**: Pre-filters dangerous OS calls (`os.system`, `socket`, `subprocess`) before container spawning.
> 2. **Kernel Seccomp Whitelist**: Restricts dangerous kernel syscalls like `ptrace`, `unshare`, and `keyctl`.
> 3. **Docker Sandboxing**: `--network none` (no internet), `--memory 256m` (cgroup RAM limit), `--pids-limit 64` (blocks fork bombs), `--read-only rootfs`, and non-root user execution (`1000:1000`).

#### Q3: How does the system handle worker crashes mid-execution without losing submissions?
> **Answer:** Celery uses AMQP late acknowledgments (`ack_late=True`). Message ACKs are sent to RabbitMQ ONLY after container evaluation finishes. If a worker process is killed (`SIGKILL`) or crashes mid-task, RabbitMQ detects the unacknowledged socket closure and immediately re-enqueues the task for another worker to pick up.

#### Q4: What happens if a submission causes infinite loops or memory leaks?
> **Answer:** Memory leaks trigger cgroup OOM killer at 256MB, returning `Memory Limit Exceeded`. Infinite loops are terminated by a host-side wall-clock watchdog timer in Python using `docker-py` container stop/kill, returning `Time Limit Exceeded`.

#### Q5: How does autoscaling work in this local environment versus production Kubernetes?
> **Answer:** In our local Docker environment, `autoscaler.py` queries RabbitMQ HTTP queue depth and scales workers using `docker compose up --scale worker=N` based on the formula `Desired = ⌈Queue Depth / Target Per Worker⌉`. In production Kubernetes, this is replaced by **KEDA (Kubernetes Event-driven Autoscaling)** using a RabbitMQ scaler trigger to horizontally scale Pod deployments.
