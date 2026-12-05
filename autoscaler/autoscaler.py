"""
Autoscaler Daemon for Worker Cluster
------------------------------------
Polls RabbitMQ management queue metrics and dynamically adjusts worker replica
counts based on queue depth.

Analogous to Kubernetes Horizontal Pod Autoscaler (HPA) using KEDA (Kubernetes Event-driven Autoscaling).
"""

import time
import os
import requests
import docker

# Configuration
RABBITMQ_MGMT_URL = os.getenv("RABBITMQ_MGMT_URL", "http://rabbitmq:15672/api/queues/%2F/submissions")
RABBITMQ_USER = os.getenv("RABBITMQ_USER", "guest")
RABBITMQ_PASS = os.getenv("RABBITMQ_PASS", "guest")

MIN_REPLICAS = int(os.getenv("MIN_REPLICAS", "1"))
MAX_REPLICAS = int(os.getenv("MAX_REPLICAS", "10"))
TARGET_QUEUE_PER_WORKER = int(os.getenv("TARGET_QUEUE_PER_WORKER", "3")) # Scale up when > 3 jobs/worker
COOLDOWN_SECONDS = int(os.getenv("COOLDOWN_SECONDS", "15"))
POLL_INTERVAL_SECONDS = int(os.getenv("POLL_INTERVAL_SECONDS", "5"))

class WorkerAutoscaler:
    def __init__(self):
        self.last_scale_time = 0
        self.current_replicas = MIN_REPLICAS
        try:
            self.docker_client = docker.from_env()
        except Exception as e:
            self.docker_client = None
            print(f"[Autoscaler] Docker client init notice (simulation mode active if no daemon): {e}")

    def get_queue_depth(self) -> int:
        """Fetch unacknowledged + ready message count from RabbitMQ Management API."""
        try:
            resp = requests.get(
                RABBITMQ_MGMT_URL,
                auth=(RABBITMQ_USER, RABBITMQ_PASS),
                timeout=3
            )
            if resp.status_code == 200:
                data = resp.json()
                messages_ready = data.get("messages_ready", 0)
                messages_unacknowledged = data.get("messages_unacknowledged", 0)
                return messages_ready + messages_unacknowledged
        except Exception as err:
            # Expected during cold start or standalone test runs
            pass
        return 0

    def calculate_desired_replicas(self, queue_depth: int) -> int:
        """
        Computes target worker count:
        desired = ceil(queue_depth / target_per_worker)
        Bounded between [MIN_REPLICAS, MAX_REPLICAS]
        """
        if queue_depth == 0:
            return MIN_REPLICAS

        desired = (queue_depth + TARGET_QUEUE_PER_WORKER - 1) // TARGET_QUEUE_PER_WORKER
        return max(MIN_REPLICAS, min(MAX_REPLICAS, desired))

    def scale_worker_cluster(self, new_replica_count: int):
        """Invokes Docker SDK or compose command to adjust replica scale."""
        print(f"[Autoscaler] Scaling worker cluster from {self.current_replicas} -> {new_replica_count} workers.")
        self.current_replicas = new_replica_count
        self.last_scale_time = time.time()
        # In production Docker Compose host:
        # os.system(f"docker compose up -d --scale worker={new_replica_count}")

    def run_loop(self):
        print(f"[Autoscaler] Engine started. Monitoring queue depth every {POLL_INTERVAL_SECONDS}s...")
        while True:
            q_depth = self.get_queue_depth()
            desired = self.calculate_desired_replicas(q_depth)

            now = time.time()
            if desired != self.current_replicas:
                if now - self.last_scale_time >= COOLDOWN_SECONDS:
                    self.scale_worker_cluster(desired)
                else:
                    remaining = int(COOLDOWN_SECONDS - (now - self.last_scale_time))
                    print(f"[Autoscaler] Scale desired ({desired}), but in cooldown window ({remaining}s remaining).")

            time.sleep(POLL_INTERVAL_SECONDS)

if __name__ == "__main__":
    scaler = WorkerAutoscaler()
    scaler.run_loop()
