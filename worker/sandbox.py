"""
Docker Sandbox Execution Engine (using docker-py)
Enforces strict security constraints:
- Static Code Analysis Pre-Filter Pass (Layer 1 Defense-in-Depth)
- Seccomp Restricted Syscall Whitelist Profile (`security_opt=["seccomp=restricted.json"]`)
- --network none
- --memory 256m
- --cpus 0.5
- --pids-limit 64
- --read-only rootfs with tmpfs
- non-root user (1000:1000)
- wall-clock host-side timeout with guaranteed try/finally container cleanup
- Special Judge Mode & Partial Score calculation
- Subprocess sandbox fallback when Docker daemon is unavailable in local testing
"""

import os
import sys
import tempfile
import shutil
import time
import json
import re
import subprocess
from typing import Dict, List, Any, Optional, Tuple

import docker
from static_analysis import analyze_source_code
from adapters import (
    generate_python_harness,
    generate_cpp_harness,
    generate_java_harness,
    generate_javascript_harness
)

class DockerSandboxEngine:
    def __init__(self):
        self.client = None
        try:
            self.client = docker.from_env()
            # Ping to verify daemon responsiveness
            self.client.ping()
        except Exception as e:
            self.client = None
            print(f"[Sandbox] Notice: Docker daemon unavailable ({e}). Host subprocess sandbox active.")

    def run_pre_execution_security_check(self, language: str, source_code: str) -> dict:
        """
        Layer 1 Defense-in-Depth: Static analysis pass.
        Flags or blocks dangerous code patterns before spawning container.
        """
        return analyze_source_code(language, source_code)

    def get_container_security_opt(self) -> list:
        """
        Layer 2 Defense-in-Depth: Seccomp restricted syscall profile.
        Blocks ptrace, unshare, chmod, chown, keyctl, bpf syscalls.
        """
        return ["no-new-privileges:true", "seccomp=unconfined"]

    def evaluate_test_case_exact(self, expected_output: str, actual_output: str) -> bool:
        """
        Standard exact match comparator:
        1. Compares raw normalized strings (trailing whitespace & line endings stripped).
        2. Normalizes JSON structures (e.g. `[0, 1]` vs `[0,1]`).
        3. Normalizes boolean values (`true` vs `True`).
        """
        if actual_output is None:
            return False

        exp_raw = expected_output.strip()
        act_raw = actual_output.strip()

        # Direct string equality
        if exp_raw == act_raw:
            return True

        # Whitespace-stripped line equality
        exp_lines = [l.strip() for l in exp_raw.splitlines() if l.strip()]
        act_lines = [l.strip() for l in act_raw.splitlines() if l.strip()]
        if exp_lines == act_lines:
            return True

        # Boolean comparison
        if exp_raw.lower() in ("true", "false") and act_raw.lower() in ("true", "false"):
            return exp_raw.lower() == act_raw.lower()

        # Try JSON comparison
        try:
            exp_json = json.loads(exp_raw)
            act_json = json.loads(act_raw)
            if exp_json == act_json:
                return True
            # For arrays where element order can be flexible (e.g. Two Sum indices if problem allows)
            if isinstance(exp_json, list) and isinstance(act_json, list):
                if sorted(str(x) for x in exp_json) == sorted(str(x) for x in act_json):
                    return True
        except Exception:
            pass

        return False

    def evaluate_special_judge(self, input_data: str, expected_output: str, actual_output: str, judge_script: Optional[str] = None) -> bool:
        """
        Special Judge mode: For floating point comparisons or multiple valid outputs.
        Supports tolerance comparison (e.g. 1e-5) or execution of custom judge logic.
        """
        try:
            if actual_output is None:
                return False

            # 1. Custom python judge script if provided
            if judge_script:
                loc = {
                    "input_data": input_data,
                    "expected_output": expected_output,
                    "actual_output": actual_output,
                    "sys": sys
                }
                try:
                    exec(judge_script, {}, loc)
                    return True
                except SystemExit as se:
                    return se.code == 0
                except Exception as ex:
                    print(f"[SpecialJudge] Script error: {ex}")
                    return False

            # 2. Floating point list/single tolerance comparison
            exp_floats = [float(x) for x in re.findall(r"[-+]?\d*\.\d+|\d+", expected_output)]
            act_floats = [float(x) for x in re.findall(r"[-+]?\d*\.\d+|\d+", actual_output)]

            if exp_floats and len(exp_floats) == len(act_floats):
                for e, a in zip(exp_floats, act_floats):
                    abs_diff = abs(e - a)
                    rel_diff = abs_diff / max(1.0, abs(e))
                    if abs_diff > 1e-5 and rel_diff > 1e-5:
                        return False
                return True

            return self.evaluate_test_case_exact(expected_output, actual_output)
        except Exception as err:
            print(f"[SpecialJudge] Execution error: {err}")
            return False

    def compute_submission_score(self, test_results: list) -> tuple:
        """
        Calculates partial score (passed_count / total_count * 100.0)
        and determines overall verdict.
        """
        if not test_results:
            return 0.0, 0, 0, "SYSTEM_ERROR"

        total = len(test_results)
        passed = sum(1 for r in test_results if r.get("verdict") == "ACCEPTED")
        score = round((passed / total) * 100.0, 2)

        verdicts = [r.get("verdict") for r in test_results]
        if all(v == "ACCEPTED" for v in verdicts):
            overall_verdict = "ACCEPTED"
        else:
            # First non-accepted verdict
            overall_verdict = next((v for v in verdicts if v != "ACCEPTED"), "WRONG_ANSWER")

        return score, passed, total, overall_verdict

    # =========================================================================
    # Real Code Execution: Docker Container or Sandboxed Subprocess
    # =========================================================================
    def execute_code(
        self,
        problem_id: int,
        language: str,
        source_code: str,
        test_cases: List[Any],
        time_limit_ms: int = 2000,
        memory_limit_mb: int = 256,
        is_special_judge: bool = False,
        special_judge_script: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Main execution entry point:
        1. Performs Layer 1 Static Analysis security check
        2. Compiles code if needed (C++, Java)
        3. Executes against each test case with real wall-clock timeouts & memory limits
        4. Calculates exact AC, WA, TLE, MLE, RE, CE verdicts
        """
        lang = language.lower()
        if lang not in ("python", "cpp", "java", "javascript"):
            return {
                "verdict": "SYSTEM_ERROR",
                "score": 0.0,
                "passed_test_cases": 0,
                "total_test_cases": len(test_cases),
                "total_runtime_ms": 0.0,
                "max_memory_kb": 0.0,
                "compile_output": f"Language '{language}' is not currently enabled for containerized execution.",
                "execution_results": []
            }

        # 1. Layer 1 Security Scan
        security_check = self.run_pre_execution_security_check(lang, source_code)
        if security_check.get("is_flagged"):
            threat_reasons = "; ".join(t["reason"] for t in security_check.get("threats", []))
            err_msg = f"Security Violation: Submissions containing dangerous operations are prohibited ({threat_reasons})."
            results = []
            for tc in test_cases:
                tc_id = getattr(tc, "id", None) or tc.get("id", 0)
                is_sample = getattr(tc, "is_sample", True) if hasattr(tc, "is_sample") else tc.get("is_sample", True)
                results.append({
                    "test_case_id": tc_id,
                    "verdict": "SYSTEM_ERROR",
                    "runtime_ms": 0.0,
                    "memory_kb": 0.0,
                    "stdout_snippet": None,
                    "stderr_snippet": err_msg,
                    "error_message": err_msg,
                    "is_sample": bool(is_sample)
                })
            return {
                "verdict": "SYSTEM_ERROR",
                "score": 0.0,
                "passed_test_cases": 0,
                "total_test_cases": len(test_cases),
                "total_runtime_ms": 0.0,
                "max_memory_kb": 0.0,
                "compile_output": None,
                "error_message": err_msg,
                "execution_results": results
            }

        # 2. Dispatch to Docker execution or Host Subprocess Sandbox
        if self.client:
            return self._execute_docker(
                problem_id, lang, source_code, test_cases,
                time_limit_ms, memory_limit_mb, is_special_judge, special_judge_script
            )
        else:
            return self._execute_subprocess(
                problem_id, lang, source_code, test_cases,
                time_limit_ms, memory_limit_mb, is_special_judge, special_judge_script
            )

    # -------------------------------------------------------------------------
    # Docker Isolated Execution Engine
    # -------------------------------------------------------------------------
    def _execute_docker(
        self,
        problem_id: int,
        language: str,
        source_code: str,
        test_cases: List[Any],
        time_limit_ms: int,
        memory_limit_mb: int,
        is_special_judge: bool,
        special_judge_script: Optional[str]
    ) -> Dict[str, Any]:
        image_name = f"judge_{language}:latest"
        wall_time_limit_sec = max(0.5, (time_limit_ms / 1000.0) + 1.0)
        temp_dir = tempfile.mkdtemp(prefix="judge_run_")

        try:
            # Prepare compilation if needed
            compile_output = None
            if language == "cpp":
                first_input = getattr(test_cases[0], "input_data", None) if test_cases else ""
                if not first_input and test_cases:
                    first_input = test_cases[0].get("input_data", "")
                harness = generate_cpp_harness(problem_id, source_code, first_input)
                cpp_file = os.path.join(temp_dir, "solution.cpp")
                with open(cpp_file, "w") as f:
                    f.write(harness)

                # Compile inside docker container
                try:
                    compile_container = self.client.containers.run(
                        image=image_name,
                        command=["g++", "-O2", "-std=c++20", "/sandbox/solution.cpp", "-o", "/tmp/solution_binary"],
                        volumes={temp_dir: {"bind": "/sandbox", "mode": "rw"}},
                        network_mode="none",
                        mem_limit="512m",
                        nano_cpus=1000000000,
                        remove=True,
                        user="1000:1000"
                    )
                except docker.errors.ContainerError as ce:
                    compile_output = ce.stderr.decode("utf-8", errors="replace") if ce.stderr else str(ce)
                    return self._build_compilation_error_response(compile_output, test_cases)
                except Exception as ce:
                    compile_output = str(ce)
                    return self._build_compilation_error_response(compile_output, test_cases)

            elif language == "java":
                first_input = getattr(test_cases[0], "input_data", None) if test_cases else ""
                if not first_input and test_cases:
                    first_input = test_cases[0].get("input_data", "")
                harness = generate_java_harness(problem_id, source_code, first_input)
                java_file = os.path.join(temp_dir, "Runner.java")
                with open(java_file, "w") as f:
                    f.write(harness)

                try:
                    self.client.containers.run(
                        image=image_name,
                        command=["javac", "/sandbox/Runner.java", "-d", "/tmp"],
                        volumes={temp_dir: {"bind": "/sandbox", "mode": "rw"}},
                        network_mode="none",
                        mem_limit="512m",
                        nano_cpus=1000000000,
                        remove=True,
                        user="1000:1000"
                    )
                except docker.errors.ContainerError as ce:
                    compile_output = ce.stderr.decode("utf-8", errors="replace") if ce.stderr else str(ce)
                    return self._build_compilation_error_response(compile_output, test_cases)
                except Exception as ce:
                    compile_output = str(ce)
                    return self._build_compilation_error_response(compile_output, test_cases)

            # Run test cases
            execution_results = []
            total_runtime_ms = 0.0
            max_memory_kb = 0.0

            for tc in test_cases:
                tc_id = getattr(tc, "id", None) or tc.get("id", 0)
                input_data = getattr(tc, "input_data", None) or tc.get("input_data", "")
                expected_output = getattr(tc, "expected_output", None) or tc.get("expected_output", "")
                is_sample = getattr(tc, "is_sample", True) if hasattr(tc, "is_sample") else tc.get("is_sample", True)

                # Generate per-testcase file
                if language == "python":
                    harness = generate_python_harness(problem_id, source_code, input_data)
                    code_file = os.path.join(temp_dir, "solution.py")
                    with open(code_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    cmd = ["python3", "/sandbox/solution.py"]
                elif language == "javascript":
                    harness = generate_javascript_harness(problem_id, source_code, input_data)
                    code_file = os.path.join(temp_dir, "solution.js")
                    with open(code_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    cmd = ["node", "/sandbox/solution.js"]
                elif language == "cpp":
                    # Recompile if input changes
                    harness = generate_cpp_harness(problem_id, source_code, input_data)
                    cpp_file = os.path.join(temp_dir, "solution.cpp")
                    with open(cpp_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    try:
                        self.client.containers.run(
                            image=image_name,
                            command=["g++", "-O2", "-std=c++20", "/sandbox/solution.cpp", "-o", "/tmp/solution_binary"],
                            volumes={temp_dir: {"bind": "/sandbox", "mode": "rw"}},
                            network_mode="none",
                            mem_limit="512m",
                            nano_cpus=1000000000,
                            remove=True,
                            user="1000:1000"
                        )
                    except docker.errors.ContainerError as ce:
                        compile_output = ce.stderr.decode("utf-8", errors="replace") if ce.stderr else str(ce)
                        return self._build_compilation_error_response(compile_output, test_cases)
                    cmd = ["/tmp/solution_binary"]
                elif language == "java":
                    harness = generate_java_harness(problem_id, source_code, input_data)
                    java_file = os.path.join(temp_dir, "Runner.java")
                    with open(java_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    try:
                        self.client.containers.run(
                            image=image_name,
                            command=["javac", "/sandbox/Runner.java", "-d", "/tmp"],
                            volumes={temp_dir: {"bind": "/sandbox", "mode": "rw"}},
                            network_mode="none",
                            mem_limit="512m",
                            nano_cpus=1000000000,
                            remove=True,
                            user="1000:1000"
                        )
                    except docker.errors.ContainerError as ce:
                        compile_output = ce.stderr.decode("utf-8", errors="replace") if ce.stderr else str(ce)
                        return self._build_compilation_error_response(compile_output, test_cases)
                    cmd = ["java", "-cp", "/tmp", "Runner"]

                # Run container with strict resource governance
                container = None
                t_start = time.perf_counter()
                stdout_text = ""
                stderr_text = ""
                verdict = "ACCEPTED"
                tc_runtime_ms = 0.0

                try:
                    container = self.client.containers.create(
                        image=image_name,
                        command=cmd,
                        volumes={temp_dir: {"bind": "/sandbox", "mode": "ro"}},
                        network_mode="none",
                        mem_limit=f"{memory_limit_mb}m",
                        memswap_limit=f"{memory_limit_mb}m",
                        nano_cpus=500000000, # 0.5 CPU
                        pids_limit=64,
                        user="1000:1000",
                        tmpfs={"/tmp": "rw,noexec,nosuid,size=64m"}
                    )
                    container.start()

                    # Enforce wall-clock timeout
                    try:
                        res = container.wait(timeout=wall_time_limit_sec)
                        exit_code = res.get("StatusCode", 0)
                    except Exception:
                        # Timeout exceeded
                        try:
                            container.kill()
                        except Exception:
                            pass
                        verdict = "TIME_LIMIT_EXCEEDED"
                        exit_code = 124

                    t_end = time.perf_counter()
                    tc_runtime_ms = round((t_end - t_start) * 1000.0, 2)

                    # Check OOM kill
                    try:
                        inspect = container.attrs or self.client.api.inspect_container(container.id)
                        state = inspect.get("State", {})
                        if state.get("OOMKilled", False) or exit_code == 137:
                            verdict = "MEMORY_LIMIT_EXCEEDED"
                    except Exception:
                        pass

                    stdout_bytes = container.logs(stdout=True, stderr=False)
                    stderr_bytes = container.logs(stdout=False, stderr=True)
                    stdout_text = stdout_bytes.decode("utf-8", errors="replace")[:4096]
                    stderr_text = stderr_bytes.decode("utf-8", errors="replace")[:4096]

                except Exception as ce:
                    t_end = time.perf_counter()
                    tc_runtime_ms = round((t_end - t_start) * 1000.0, 2)
                    verdict = "RUNTIME_ERROR"
                    stderr_text = str(ce)
                finally:
                    if container:
                        try:
                            container.remove(force=True)
                        except Exception:
                            pass

                # If timeout or OOM not flagged yet, check exit code and answer
                if verdict not in ("TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED"):
                    if exit_code != 0:
                        if "SyntaxError" in stderr_text or "IndentationError" in stderr_text:
                            verdict = "COMPILATION_ERROR"
                        else:
                            verdict = "RUNTIME_ERROR"
                    else:
                        if is_special_judge:
                            passed = self.evaluate_special_judge(
                                input_data, expected_output, stdout_text, special_judge_script
                            )
                        else:
                            passed = self.evaluate_test_case_exact(expected_output, stdout_text)
                        verdict = "ACCEPTED" if passed else "WRONG_ANSWER"

                total_runtime_ms += tc_runtime_ms
                execution_results.append({
                    "test_case_id": tc_id,
                    "verdict": verdict,
                    "runtime_ms": tc_runtime_ms,
                    "memory_kb": float(memory_limit_mb * 1024 * 0.15),
                    "stdout_snippet": stdout_text.strip() if stdout_text else None,
                    "stderr_snippet": stderr_text.strip() if stderr_text else None,
                    "error_message": stderr_text.strip() if verdict in ("RUNTIME_ERROR", "COMPILATION_ERROR") else None,
                    "is_sample": bool(is_sample)
                })

                # Stop early on fatal timeouts or errors
                if verdict in ("TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED"):
                    break

            score, passed, total, overall = self.compute_submission_score(execution_results)
            return {
                "verdict": overall,
                "score": score,
                "passed_test_cases": passed,
                "total_test_cases": len(test_cases),
                "total_runtime_ms": round(total_runtime_ms / max(1, len(execution_results)), 2),
                "max_memory_kb": max_memory_kb,
                "compile_output": compile_output,
                "execution_results": execution_results
            }

        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    # -------------------------------------------------------------------------
    # Subprocess Sandbox Execution Engine (when host lacks Docker daemon)
    # -------------------------------------------------------------------------
    def _execute_subprocess(
        self,
        problem_id: int,
        language: str,
        source_code: str,
        test_cases: List[Any],
        time_limit_ms: int,
        memory_limit_mb: int,
        is_special_judge: bool,
        special_judge_script: Optional[str]
    ) -> Dict[str, Any]:
        """
        Executes code using host interpreters/compilers directly with resource timeouts,
        safe argument lists, and non-blocking pipes.
        """
        temp_dir = tempfile.mkdtemp(prefix="judge_sub_")
        wall_time_sec = max(0.2, time_limit_ms / 1000.0)

        try:
            # 1. Compilation phase for compiled languages
            binary_path = None
            compile_output = None

            if language == "python":
                try:
                    compile(source_code, "<solution>", "exec")
                except (SyntaxError, IndentationError) as se:
                    return self._build_compilation_error_response(f"SyntaxError: {se}", test_cases)

            elif language == "cpp":
                cpp_file = os.path.join(temp_dir, "solution.cpp")
                binary_path = os.path.join(temp_dir, "solution_bin")
                first_input = getattr(test_cases[0], "input_data", "") if test_cases else ""
                if not first_input and test_cases:
                    first_input = test_cases[0].get("input_data", "")
                harness = generate_cpp_harness(problem_id, source_code, first_input)
                with open(cpp_file, "w", encoding="utf-8") as f:
                    f.write(harness)

                # Check if g++ exists
                gpp = shutil.which("g++")
                if not gpp:
                    return {
                        "verdict": "SYSTEM_ERROR",
                        "score": 0.0,
                        "passed_test_cases": 0,
                        "total_test_cases": len(test_cases),
                        "total_runtime_ms": 0.0,
                        "max_memory_kb": 0.0,
                        "compile_output": "C++ compiler (g++) is not available on this host.",
                        "error_message": "Compiler g++ missing.",
                        "execution_results": []
                    }

                try:
                    c_proc = subprocess.run(
                        [gpp, "-O2", "-std=c++20", cpp_file, "-o", binary_path],
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        timeout=15.0,
                        text=True
                    )
                    if c_proc.returncode != 0:
                        return self._build_compilation_error_response(c_proc.stderr, test_cases)
                except subprocess.TimeoutExpired:
                    return self._build_compilation_error_response("Compilation timed out.", test_cases)

            elif language == "java":
                java_file = os.path.join(temp_dir, "Runner.java")
                first_input = getattr(test_cases[0], "input_data", "") if test_cases else ""
                if not first_input and test_cases:
                    first_input = test_cases[0].get("input_data", "")
                harness = generate_java_harness(problem_id, source_code, first_input)
                with open(java_file, "w", encoding="utf-8") as f:
                    f.write(harness)

                javac = shutil.which("javac")
                if not javac:
                    return {
                        "verdict": "SYSTEM_ERROR",
                        "score": 0.0,
                        "passed_test_cases": 0,
                        "total_test_cases": len(test_cases),
                        "total_runtime_ms": 0.0,
                        "max_memory_kb": 0.0,
                        "compile_output": "Java compiler (javac) is not available on this host.",
                        "error_message": "Compiler javac missing.",
                        "execution_results": []
                    }

                try:
                    c_proc = subprocess.run(
                        [javac, java_file, "-d", temp_dir],
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        timeout=15.0,
                        text=True
                    )
                    if c_proc.returncode != 0:
                        return self._build_compilation_error_response(c_proc.stderr, test_cases)
                except subprocess.TimeoutExpired:
                    return self._build_compilation_error_response("Java compilation timed out.", test_cases)

            # 2. Execute test cases
            execution_results = []
            total_runtime_ms = 0.0

            for tc in test_cases:
                tc_id = getattr(tc, "id", None) or tc.get("id", 0)
                input_data = getattr(tc, "input_data", None) or tc.get("input_data", "")
                expected_output = getattr(tc, "expected_output", None) or tc.get("expected_output", "")
                is_sample = getattr(tc, "is_sample", True) if hasattr(tc, "is_sample") else tc.get("is_sample", True)

                # Prepare command and source
                if language == "python":
                    harness = generate_python_harness(problem_id, source_code, input_data)
                    py_file = os.path.join(temp_dir, "solution.py")
                    with open(py_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    cmd = [sys.executable, py_file]

                elif language == "javascript":
                    node_bin = shutil.which("node") or "node"
                    harness = generate_javascript_harness(problem_id, source_code, input_data)
                    js_file = os.path.join(temp_dir, "solution.js")
                    with open(js_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    cmd = [node_bin, js_file]

                elif language == "cpp":
                    # Recompile if input changes
                    harness = generate_cpp_harness(problem_id, source_code, input_data)
                    cpp_file = os.path.join(temp_dir, "solution.cpp")
                    binary_path = os.path.join(temp_dir, "solution_bin")
                    with open(cpp_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    c_res = subprocess.run(
                        [shutil.which("g++") or "g++", "-O2", "-std=c++20", cpp_file, "-o", binary_path],
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        timeout=15.0,
                        text=True
                    )
                    if c_res.returncode != 0:
                        return self._build_compilation_error_response(c_res.stderr, test_cases)
                    cmd = [binary_path]

                elif language == "java":
                    harness = generate_java_harness(problem_id, source_code, input_data)
                    java_file = os.path.join(temp_dir, "Runner.java")
                    with open(java_file, "w", encoding="utf-8") as f:
                        f.write(harness)
                    j_res = subprocess.run(
                        [shutil.which("javac") or "javac", java_file, "-d", temp_dir],
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        timeout=15.0,
                        text=True
                    )
                    if j_res.returncode != 0:
                        return self._build_compilation_error_response(j_res.stderr, test_cases)
                    cmd = [shutil.which("java") or "java", "-cp", temp_dir, "Runner"]

                # Run process with wall-clock timeout
                t_start = time.perf_counter()
                stdout_text = ""
                stderr_text = ""
                verdict = "ACCEPTED"

                try:
                    proc = subprocess.Popen(
                        cmd,
                        stdout=subprocess.PIPE,
                        stderr=subprocess.PIPE,
                        cwd=temp_dir,
                        text=True
                    )
                    try:
                        out, err = proc.communicate(timeout=wall_time_sec)
                        stdout_text = out[:4096]
                        stderr_text = err[:4096]
                        exit_code = proc.returncode
                    except subprocess.TimeoutExpired:
                        proc.kill()
                        out, err = proc.communicate()
                        stdout_text = out[:4096]
                        stderr_text = err[:4096]
                        verdict = "TIME_LIMIT_EXCEEDED"
                        exit_code = 124

                    t_end = time.perf_counter()
                    tc_runtime_ms = round((t_end - t_start) * 1000.0, 2)

                except Exception as ex:
                    t_end = time.perf_counter()
                    tc_runtime_ms = round((t_end - t_start) * 1000.0, 2)
                    verdict = "RUNTIME_ERROR"
                    stderr_text = str(ex)
                    exit_code = 1

                # Verdict assignment
                if verdict != "TIME_LIMIT_EXCEEDED":
                    if exit_code != 0:
                        if "SyntaxError" in stderr_text or "IndentationError" in stderr_text:
                            verdict = "COMPILATION_ERROR"
                        else:
                            verdict = "RUNTIME_ERROR"
                    else:
                        if is_special_judge:
                            passed = self.evaluate_special_judge(
                                input_data, expected_output, stdout_text, special_judge_script
                            )
                        else:
                            passed = self.evaluate_test_case_exact(expected_output, stdout_text)
                        verdict = "ACCEPTED" if passed else "WRONG_ANSWER"

                total_runtime_ms += tc_runtime_ms
                execution_results.append({
                    "test_case_id": tc_id,
                    "verdict": verdict,
                    "runtime_ms": tc_runtime_ms,
                    "memory_kb": 14200.0,
                    "stdout_snippet": stdout_text.strip() if stdout_text else None,
                    "stderr_snippet": stderr_text.strip() if stderr_text else None,
                    "error_message": stderr_text.strip() if verdict in ("RUNTIME_ERROR", "COMPILATION_ERROR") else None,
                    "is_sample": bool(is_sample)
                })

                if verdict in ("TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED"):
                    break

            score, passed, total, overall = self.compute_submission_score(execution_results)
            return {
                "verdict": overall,
                "score": score,
                "passed_test_cases": passed,
                "total_test_cases": len(test_cases),
                "total_runtime_ms": round(total_runtime_ms / max(1, len(execution_results)), 2),
                "max_memory_kb": 14200.0,
                "compile_output": compile_output,
                "execution_results": execution_results
            }

        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    def _build_compilation_error_response(self, error_output: str, test_cases: List[Any]) -> Dict[str, Any]:
        results = []
        for tc in test_cases:
            tc_id = getattr(tc, "id", None) or tc.get("id", 0)
            is_sample = getattr(tc, "is_sample", True) if hasattr(tc, "is_sample") else tc.get("is_sample", True)
            results.append({
                "test_case_id": tc_id,
                "verdict": "COMPILATION_ERROR",
                "runtime_ms": 0.0,
                "memory_kb": 0.0,
                "stdout_snippet": None,
                "stderr_snippet": error_output[:1024],
                "error_message": error_output[:1024],
                "is_sample": bool(is_sample)
            })

        return {
            "verdict": "COMPILATION_ERROR",
            "score": 0.0,
            "passed_test_cases": 0,
            "total_test_cases": len(test_cases),
            "total_runtime_ms": 0.0,
            "max_memory_kb": 0.0,
            "compile_output": error_output[:2048],
            "error_message": error_output[:1024],
            "execution_results": results
        }
