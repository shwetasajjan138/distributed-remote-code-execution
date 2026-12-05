# Distributed Remote Code Execution & Evaluation System
## Comprehensive Academic Technical Report & Final Architecture Documentation

---

### Executive Summary
This project presents a scalable, fault-tolerant, and secure **Distributed Remote Code Execution & Online Judge System** designed for academic evaluations, competitive programming contests (ICPC style), and CI/CD code verification pipelines. Built with asynchronous microservices architecture, the system decouples task intake from code execution via RabbitMQ priority message queues, Celery worker clusters, Docker container sandboxing with Linux cgroups and seccomp profiles, and a dynamic Horizontally Scaled Worker Daemon.

---

### Key Architectural Phases & Technical Highlights

| Phase # | Subsystem / Feature Module | Implementation Architecture & Security Details |
|---|---|---|
| **Phase 0** | Monorepo Setup & Schema | Full TypeScript SPA frontend, FastAPI REST backend, Celery Python worker engine, PostgreSQL relational DB schemas. |
| **Phase 1** | Database Models | Async SQLAlchemy ORM models for Users, Problems, Submissions, TestCases, ExecutionResults, and AuditLogs with JWT authentication. |
| **Phase 2** | RabbitMQ AMQP Broker | Decoupled asynchronous message queue using RabbitMQ with `x-max-priority: 10` AMQP exchanges. |
| **Phase 3** | Celery Worker Subsystem | Multi-process worker pool listening to task queues, executing sandboxed evaluation runs. |
| **Phase 4** | Docker Sandboxing Engine | Hardened isolated containers with `--network none`, `--memory 256m`, `--cpus 0.5`, `--pids-limit 64`, read-only rootfs, and non-root user (1000:1000). |
| **Phase 5** | Multi-Language Support | Code execution runners supporting Python 3.11, C++17 (GCC 13), and Java 17 (OpenJDK). |
| **Phase 6** | Host-Side Wall-Clock Timeout | Host Python process enforces strict wall-clock timeout via `docker-py` with guaranteed try/finally container teardown. |
| **Phase 7** | Dead Letter Queue (DLQ) | Failed submissions after 3 max retries are safely routed to DLQ with exponential backoff retry logic to prevent poison pills. |
| **Phase 8** | Interactive Web Dashboard | React 18 + Tailwind CSS single-page interface with live architecture diagrams, monorepo file viewers, and execution controls. |
| **Phase 9** | Authentication & RBAC | JWT Bearer token authentication with Role-Based Access Control (Student vs Instructor vs Admin). |
| **Phase 10**| Partial Scoring & Special Judge | Evaluates custom floating-point tolerances, partial credit scores across subtasks, and hides secret hidden test case inputs from public API outputs. |
| **Phase 11**| AMQP Queue Priority & Rate Limiter | Token-bucket sliding window rate limiter (5 req / 30s) returning HTTP 429 Retry-After, and P:10 Contest queue pre-emption over P:5 Practice queue. |
| **Phase 12**| Worker Cluster Autoscaler | Queue-depth HPA daemon (`autoscaler.py`) scaling worker replicas based on `⌈Queue Depth / Target Per Worker⌉`. |
| **Phase 13**| Multi-Layer Security Hardening | Layer 1 AST/Regex pre-execution static analysis scanner + Layer 2 Seccomp restricted Linux kernel syscall whitelist profile + gVisor/Firecracker notes. |
| **Phase 14**| Observability & Monitoring | Prometheus 2.47 metrics exporter (`/metrics`), Alertmanager poison pill rules, and Grafana dashboard model (`grafana_dashboard.json`). |
| **Phase 15**| Fault Tolerance & Chaos Testing | Automated chaos testing suite (`/tests/chaos_test.py`) proving zero task loss during SIGKILL worker crashes and network partition recovery. |
| **Phase 16**| Live Contest Mode & Scoreboard | ICPC grand championship live standings scoreboard with problem-wise penalty time calculation and freeze mode. |

---

### Security & Defense-in-Depth Matrix

```
[ User Code Submission ]
          │
          ▼
┌────────────────────────────────────────────────────────┐
│ Layer 1: AST / Regex Pre-Execution Static Scanner       │
│ Blocks os.system, socket creation, system calls        │
└─────────────────────────┬──────────────────────────────┘
                          │ Safe Code Passed
                          ▼
┌────────────────────────────────────────────────────────┐
│ Layer 2: Seccomp Linux Kernel Syscall Whitelist         │
│ Errs out on ptrace, unshare, chmod, chown, keyctl      │
└─────────────────────────┬──────────────────────────────┘
                          │
                          ▼
┌────────────────────────────────────────────────────────┐
│ Layer 3: Docker CGroups & Namespace Isolation           │
│ --network none  --memory 256m  --pids-limit 64         │
│ --read-only rootfs + 64MB tmpfs  --user 1000:1000       │
└────────────────────────────────────────────────────────┘
```

---

### System Architecture Verification

```bash
# To spin up the complete containerized stack:
docker compose up -d --scale worker=3

# Run unit & API integration tests:
pytest tests/

# Run chaos engineering fault tolerance tests:
python tests/chaos_test.py
```
