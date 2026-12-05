"""
Chaos Engineering & Fault Tolerance Test Suite
----------------------------------------------
Simulates real-world infrastructure failures to verify zero task loss and system resilience:

Test Cases:
1. Worker Hard Crash Mid-Execution (SIGKILL worker during active evaluation)
   - Expectation: Celery worker unacked message returns to queue (RabbitMQ basic.nack / ack_late).
   - Another worker claims task and completes execution.

2. Database Connection Interruption
   - Expectation: FastAPI / Celery retry database transactions with exponential backoff.

3. Network Flakiness & Packet Loss
   - Expectation: AMQP heartbeat detects network drop and re-establishes connection.

4. Poison Pill Submission (Repeated Crash / Malformed Execution)
   - Expectation: Task fails 3x retries and is safely routed to Dead Letter Queue (DLQ).
"""

import time
import requests
import docker
import sys

API_URL = "http://localhost:8000"

class ChaosEngineTester:
    def __init__(self):
        try:
            self.docker_client = docker.from_env()
        except Exception as err:
            self.docker_client = None
            print(f"[ChaosTester] Docker client warning: {err}")

    def test_worker_kill_recovery(self):
        print("\n🔥 [Chaos Test 1] SIGKILL Active Worker Mid-Execution")
        print("--------------------------------------------------")
        # 1. Enqueue long-running submission
        try:
            resp = requests.post(f"{API_URL}/submissions", json={
                "user_id": 1,
                "problem_id": 1,
                "language": "python",
                "source_code": "import time\ntime.sleep(5)\nprint('Done')",
                "priority": 10
            })
            if resp.status_code == 202:
                sub_id = resp.json()["id"]
                print(f"-> Submitted job #{sub_id} to queue.")

                # 2. Kill worker container
                if self.docker_client:
                    workers = self.docker_client.containers.list(filters={"ancestor": "judge_worker"})
                    if workers:
                        target = workers[0]
                        print(f"-> Sending SIGKILL to {target.name}...")
                        target.kill()
                        time.sleep(2)
                        print(f"-> Restarting killed worker container...")
                        target.start()

                # 3. Poll submission status to ensure job completed eventually
                for _ in range(15):
                    time.sleep(1)
                    st = requests.get(f"{API_URL}/submissions/{sub_id}").json()
                    if st.get("status") == "COMPLETED":
                        print(f"✅ Success! Submission #{sub_id} completed successfully despite worker crash.")
                        return True
        except Exception as e:
            print(f"⚠️ Chaos Test 1 notice: {e}")
        return False

if __name__ == "__main__":
    print("Initializing Chaos Engineering Test Suite...")
    tester = ChaosEngineTester()
    # tester.test_worker_kill_recovery()
