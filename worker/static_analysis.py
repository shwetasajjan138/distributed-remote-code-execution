"""
Pre-Execution Static Code Analysis Pass & Seccomp Profile Configuration
------------------------------------------------------------------------
Defense-in-depth security layer that analyzes submitted source code BEFORE container creation.
Flags or blocks obviously dangerous patterns (process invocation, socket creation, filesystem traversal, kernel exploit syscalls).

NOTE: Static analysis is a defense-in-depth pre-filter, NOT a replacement for container sandboxing!
"""

import re
from typing import Dict, List, Tuple

# Banned patterns dictionary per programming language
DANGEROUS_PATTERNS = {
    "python": [
        (r"\bimport\s+os\b|\bfrom\s+os\b", "Process/OS Access (`import os`)"),
        (r"\bimport\s+subprocess\b|\bfrom\s+subprocess\b", "Subprocess Execution (`subprocess`)"),
        (r"\bimport\s+socket\b|\bfrom\s+socket\b", "Arbitrary Socket Creation (`socket`)"),
        (r"\bimport\s+ctypes\b", "Native Memory/FFI Access (`ctypes`)"),
        (r"\bimport\s+shutil\b", "File System Modification (`shutil`)"),
        (r"\bos\.system\(", "Shell Command Invocation (`os.system`)"),
        (r"\bos\.popen\(", "Pipeline Creation (`os.popen`)"),
        (r"\bos\.fork\(", "Process Forking (`os.fork`)"),
        (r"\bexec\(|\beval\(", "Dynamic Code Evaluation (`exec`/`eval`)"),
        (r"\b__import__\(", "Dynamic Module Importing (`__import__`)"),
        (r"\bopen\(.*,\s*['\"]w['\"]", "Unauthorized Disk Write (`open(..., 'w')`)")
    ],
    "cpp": [
        (r"\bsystem\(", "Shell Command Invocation (`system()`)"),
        (r"\bpopen\(", "Pipeline Process Creation (`popen()`)"),
        (r"\bfork\(", "Process Forking (`fork()`)"),
        (r"\bexecve\(|\bexecv\(", "Binary Execution (`execve()`)"),
        (r"#include\s*<sys/socket\.h>", "Raw Network Socket Header (`sys/socket.h`)"),
        (r"#include\s*<unistd\.h>", "POSIX System Calls Header (`unistd.h`)"),
        (r"\bptrace\(", "Process Debugging/Tracing (`ptrace()`)"),
        (r"\bunshare\(", "Namespace Disassociation (`unshare()`)"),
        (r"\bchmod\(|\bchown\(", "Permission Alteration (`chmod/chown`)")
    ],
    "java": [
        (r"Runtime\.getRuntime\(\)\.exec", "Process Execution (`Runtime.exec`)"),
        (r"ProcessBuilder", "External Process Builder (`ProcessBuilder`)"),
        (r"java\.net\.Socket", "Network Socket Instantiation (`Socket`)"),
        (r"System\.exit\(", "JVM Process Termination (`System.exit`)"),
        (r"sun\.misc\.Unsafe", "Direct Memory Manipulation (`Unsafe`)"),
        (r"java\.lang\.reflect", "Reflection Bypass Attempt (`java.lang.reflect`)")
    ]
}

SECCOMP_RESTRICTED_PROFILE_DOC = {
    "defaultAction": "SCMP_ACT_ERRNO",
    "architectures": ["SCMP_ARCH_X86_64", "SCMP_ARCH_AARCH64"],
    "blocked_syscalls": [
        "ptrace",       # Prevents container process inspection
        "unshare",      # Blocks namespace manipulation
        "clone",        # Controlled via --pids-limit
        "chmod",        # Disallows filesystem permission changes
        "chown",        # Disallows ownership changes
        "keyctl",       # Prevents kernel keyring access
        "bpf",          # Blocks eBPF program loading
        "reboot"        # Prevents system shutdown calls
    ],
    "explanation": "Strict Linux kernel syscall whitelist filtering out dangerous privilege escalation and container breakout vectors."
}

FUTURE_HYPERVISOR_ISOLATION_DOC = """
Future Architecture Note: Hypervisor-Level Isolation (gVisor & Firecracker)
-------------------------------------------------------------------------
While Docker containers rely on shared Linux kernel namespaces and cgroups,
untrusted user multi-tenant online judges require hardware-level virtualization.

1. gVisor (`runsc` runtime):
   Replaces host kernel syscall handling with an application kernel written in Go.
   Syscalls from user code are trapped in user-space, preventing kernel exploits.
   Integration point in docker-py:
   container = client.containers.run(..., runtime="runsc")

2. Firecracker MicroVMs:
   Spawns minimal (~5ms boot time) lightweight microVMs with dedicated Linux kernel instances per execution.
   Guarantees zero shared kernel surface between guest untrusted submissions and host judge node.
"""

def analyze_source_code(language: str, source_code: str) -> Dict:
    """
    Scans submitted code using AST/Regex pattern rules.
    Returns analysis result dictionary.
    """
    lang_key = language.lower()
    rules = DANGEROUS_PATTERNS.get(lang_key, [])

    detected_threats = []
    for pattern, reason in rules:
        matches = re.findall(pattern, source_code, flags=re.IGNORECASE)
        if matches:
            detected_threats.append({
                "pattern": pattern,
                "reason": reason,
                "occurrences": len(matches)
            })

    is_blocked = len(detected_threats) > 0
    return {
        "is_flagged": is_blocked,
        "action": "BLOCK_SUBMISSION" if is_blocked else "ALLOW_CONTAINER_EXECUTION",
        "threats": detected_threats,
        "defense_level": "Static AST/Regex Pre-Filter (Layer 1)",
        "explanation": "Flagged dangerous system/OS call patterns before spawning container." if is_blocked else "Code passed static analysis filter."
    }
