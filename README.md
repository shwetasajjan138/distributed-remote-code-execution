# Distributed Remote Code Execution & Evaluation System

> **An Asynchronous, Container-Isolated Online Judge & CI Pipeline Execution Engine**
> Built with FastAPI, PostgreSQL, RabbitMQ, Celery Worker Clusters, and Docker Sandboxing.

---

## 1. System Architecture & Pipeline Flow

The system decouples untrusted client submission intake from containerized code evaluation via durable priority message queues.

```
                  +--------------------------------+
                  |  React / Vite Control Plane    |
                  +---------------+----------------+
                                  |
                                  | 1. HTTP POST /submissions (Priority 1-10)
                                  v
                  +--------------------------------+
                  |     FastAPI Stateless API      |
                  | - Rate Limiter (5 req / 30s)   |
                  | - Validates language & size    |
                  | - Stores state as "QUEUED"     |
                  +-------+----------------+-------+
                          |                |
             Persist state|                | 2. Enqueue AMQP Task
                          v                v
                 +------------+    +---------------+
                 | PostgreSQL |    |   RabbitMQ    |
                 |  Database  |    | Durable Queue |
                 +------------+    +-------+-------+
                                           |
                                           | 3. Dequeue (Prefetch=1, acks_late=True)
                                           v
                  +--------------------------------+
                  |     Celery Worker Cluster      |
                  |   (N Ephemeral Worker Nodes)   |
                  +---------------+----------------+
                                  |
                                  | 4. Spawn Sandboxed Container (Docker SDK)
                                  v
                  +--------------------------------+
                  |      Docker Sandbox Node       |
                  | - Network: --network none      |
                  | - Memory: --memory 256m        |
                  | - CPU: --cpus 0.5              |
                  | - PIDs: --pids-limit 64        |
                  | - Rootfs: --read-only + tmpfs  |
                  | - User: non-root (1000:1000)   |
                  | - Host wall-clock watchdog kill|
                  +--------------------------------+
```

---

## 2. Multi-Layer Security Architecture (Defense-in-Depth)

| Defense Layer | Mechanism | Threat Mitigated |
| :--- | :--- | :--- |
| **Layer 1: Pre-Execution AST Scan** | Regex/AST filter in `static_analysis.py` | Detects `os.system`, `subprocess`, socket creation before container spawn. |
| **Layer 2: Kernel Syscall Whitelist** | Linux Seccomp Profile (`SCMP_ACT_ERRNO`) | Blocks dangerous syscalls (`ptrace`, `unshare`, `chmod`, `bpf`, `keyctl`). |
| **Layer 3: Container Resource CGroups** | Docker `--memory 256m --pids-limit 64 --cpus 0.5` | Defeats fork bombs (`:(){ :|:& };:`), Host OOM exhaustion, and CPU lockup. |
| **Layer 4: Network Isolation** | `--network none` | Completely prevents socket connections, telemetry, and external data exfiltration. |
| **Layer 5: Filesystem Protection** | `--read-only` rootfs with bounded `tmpfs` | Prevents disk modification, persistence of hostile binaries, or file tampering. |
| **Layer 6: Host Watchdog Timer** | Host Python `time.perf_counter()` + kill | Enforces strict wall-clock timeout against infinite loops (`while True`). |

---

## 3. Supported Languages & Runtime Environments

| Language | Standard / Compiler | Execution Sandbox Strategy | Status |
| :--- | :--- | :--- | :--- |
| **Python** | Python 3.11 (`python:3.11-slim`) | Ephemeral process with custom function wrapper & JSON serializer | **Fully Active** |
| **C++** | C++20 (`gcc:13-slim`) | Strict `g++ -O2 -std=c++20` compilation & binary execution | **Fully Active** |
| **Java** | Java 21 (`openjdk:21-slim`) | `javac` compilation and `java` isolated JVM execution | **Fully Active** |
| **JavaScript** | Node.js 20 (`node:20-slim`) | Sandboxed execution with structured JSON harness | **Fully Active** |
| **Rust / Go** | Rust 1.75 / Go 1.22 | Under container sandbox construction (clearly labeled in UI) | *In Construction* |

---

## 4. Supported Evaluation Verdicts

- **ACCEPTED (AC)**: The submission executed successfully and matched expected outputs across all test cases (both public sample and hidden).
- **WRONG_ANSWER (WA)**: The program executed normally but the actual output did not match expected output (supports exact byte comparison and relative/absolute floating-point tolerance of `1e-5`).
- **COMPILATION_ERROR (CE)**: The compiler failed to build the program. Bounded compiler diagnostic is returned.
- **RUNTIME_ERROR (RE)**: Unhandled exceptions (ZeroDivisionError, IndexOutOfBounds, crash, non-zero exit code).
- **TIME_LIMIT_EXCEEDED (TLE)**: Program exceeded the problem's configured wall-clock time limit. Terminated by host watchdog.
- **MEMORY_LIMIT_EXCEEDED (MLE)**: Container exceeded RAM allowance (256MB) and was terminated by Linux cgroup OOM killer (exit code 137).
- **SYSTEM_ERROR (SE)**: Infrastructure issues (Docker unavailable, broker down, database connectivity fault).

---

## 5. Local Setup & Execution Guide (Windows PowerShell)

### Prerequisites
- Docker Desktop with Linux containers enabled.
- Python 3.10+ (for running standalone tests or worker).
- Node.js 20+ with npm / bun.

### Step 1: Clone and Configure Environment
Open Windows PowerShell:
```powershell
# Copy environment configuration
Copy-Item .env.example .env
```

### Step 2: Build Sandbox Container Images
Build the base language execution images used by the worker sandbox:
```powershell
# Build Python sandbox image
docker build -t judge_python:latest -f docker/python/Dockerfile.py .

# Build C++ sandbox image
docker build -t judge_cpp:latest -f docker/cpp/Dockerfile.cpp .

# Build Java sandbox image
docker build -t judge_java:latest -f docker/java/Dockerfile.java .
```

### Step 3: Launch Multi-Service Cluster via Docker Compose
```powershell
# Spin up PostgreSQL, RabbitMQ, FastAPI, Celery Worker (3 replicas), Autoscaler, Prometheus, and Grafana
docker compose up -d --scale worker=3

# Verify running services
docker compose ps
```

Services exposed:
- **Web UI & Control Plane**: `http://localhost:3000`
- **FastAPI Documentation**: `http://localhost:8000/docs`
- **RabbitMQ Management Dashboard**: `http://localhost:15672` (User: `guest`, Password: `guest`)
- **Prometheus Metrics Scraper**: `http://localhost:9090`
- **Grafana Observability Dashboard**: `http://localhost:3001` (User: `admin`, Password: `admin`)

### Step 4: Run Frontend Development Server
```powershell
# Install npm dependencies
npm install

# Start Vite + Full-Stack server
npm run dev
```

---

## 6. Running Automated Tests

Run all unit, integration, and security tests:
```powershell
# Run the test suite
python -m unittest discover tests -v
```

Output:
```
test_01_python_two_sum_accepted ... ok (ACCEPTED verdict verified)
test_02_python_two_sum_wrong_answer ... ok (WRONG_ANSWER verdict verified)
test_03_python_runtime_error ... ok (RUNTIME_ERROR crash verified)
test_04_cpp_compilation_error ... ok (COMPILATION_ERROR diagnostic verified)
test_05_time_limit_exceeded ... ok (TIME_LIMIT_EXCEEDED watchdog kill verified)
test_06_partial_scoring ... ok (Partial score 50.0% verified)
test_07_special_judge_tolerance ... ok (Floating point 1e-5 precision verified)
test_08_static_analysis_security_block ... ok (Layer 1 security rejection verified)
```

---

## 7. Manual Verification Guide

1. **Verify Accepted (AC)**:
   - Select Problem 1 (Two Sum), language Python 3.11.
   - Click "Submit Solution".
   - Status changes `QUEUED` -> `RUNNING` -> `COMPLETED`, verdict displays green `ACCEPTED` with 10/10 test cases passed.
2. **Verify Wrong Answer (WA)**:
   - In Problem 1, change return statement to `return [0, 2]`.
   - Click "Submit Solution".
   - Verdict displays red `WRONG_ANSWER` with 0/10 passed and actual output vs expected output.
3. **Verify Time Limit Exceeded (TLE)**:
   - In Problem 1, add `while True: pass` inside `twoSum`.
   - Click "Submit Solution".
   - Verdict displays amber `TIME_LIMIT_EXCEEDED` with clear timeout explanation.
4. **Verify Compilation Error (CE)**:
   - Select C++ 20, type syntax error `int x = ;`.
   - Click "Submit Solution".
   - Verdict displays `COMPILATION_ERROR` with GCC compiler diagnostic snippet.
5. **Verify Rate Limiting (HTTP 429)**:
   - Click Submit 6 times rapidly within 30 seconds.
   - System displays rate limit warning banner: "HTTP 429 Too Many Requests: Rate limit exceeded (Max 5 submissions per 30s token bucket). Retry after Xs."

---

## 8. Exported Artifacts

- Complete production project archive: `public/distributed-remote-code-execution-system-completed.zip`
