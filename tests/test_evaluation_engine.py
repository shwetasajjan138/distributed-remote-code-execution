"""
Unit & Integration Tests for Evaluation Engine & Sandbox Verdicts
-----------------------------------------------------------------
Verifies all core evaluation verdicts:
1. Correct solution -> ACCEPTED (AC)
2. Incorrect solution -> WRONG_ANSWER (WA)
3. Unhandled exception / crash -> RUNTIME_ERROR (RE)
4. Compilation error -> COMPILATION_ERROR (CE)
5. Infinite loop / timeout -> TIME_LIMIT_EXCEEDED (TLE)
6. Partial scoring & verdict aggregation
7. Defense-in-depth static analysis rejection
"""

import sys
import os
import unittest

sys.path.append(os.path.join(os.path.dirname(__file__), "..", "worker"))
from sandbox import DockerSandboxEngine

class TestEvaluationEngine(unittest.TestCase):
    def setUp(self):
        self.sandbox = DockerSandboxEngine()

    def test_01_python_two_sum_accepted(self):
        """1. A correct Python solution returns ACCEPTED."""
        code = """class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in seen:
                return [seen[diff], i]
            seen[num] = i
        return []
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True},
            {"id": 2, "input_data": "nums = [3,2,4], target = 6", "expected_output": "[1, 2]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "ACCEPTED", f"Expected ACCEPTED, got {result['verdict']}")
        self.assertEqual(result["passed_test_cases"], 2)
        self.assertEqual(result["score"], 100.0)

    def test_02_python_two_sum_wrong_answer(self):
        """2. A valid program with incorrect output returns WRONG_ANSWER."""
        code = """class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        return [0, 2] # Deliberate wrong indices
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "WRONG_ANSWER")
        self.assertEqual(result["passed_test_cases"], 0)

    def test_03_python_runtime_error(self):
        """3. A Python runtime exception returns RUNTIME_ERROR."""
        code = """class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        raise ZeroDivisionError("Deliberate crash: 1 / 0")
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "RUNTIME_ERROR")
        self.assertEqual(result["passed_test_cases"], 0)

    def test_04_cpp_compilation_error(self):
        """4. A C++ compilation failure returns COMPILATION_ERROR with diagnostic."""
        invalid_cpp = """#include <iostream>
class Solution {
public:
    std::vector<int> twoSum() {
        THIS_IS_A_SYNTAX_ERROR_NO_SEMICOLON
        return 42;
    }
};
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="cpp",
            source_code=invalid_cpp,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        # If g++ is missing on host without docker, returns SYSTEM_ERROR or COMPILATION_ERROR
        self.assertIn(result["verdict"], ("COMPILATION_ERROR", "SYSTEM_ERROR"))

    def test_05_time_limit_exceeded(self):
        """5. An infinite loop exceeds timeout and returns TIME_LIMIT_EXCEEDED."""
        code = """class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        while True:
            pass
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=600 # 600ms timeout
        )
        self.assertEqual(result["verdict"], "TIME_LIMIT_EXCEEDED")

    def test_06_partial_scoring(self):
        """6. A solution passing 1 of 2 tests gets partial score and WRONG_ANSWER verdict."""
        code = """class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        if target == 9:
            return [0, 1] # Passes case 1
        return [99, 99]   # Fails case 2
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True},
            {"id": 2, "input_data": "nums = [3,2,4], target = 6", "expected_output": "[1, 2]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "WRONG_ANSWER")
        self.assertEqual(result["passed_test_cases"], 1)
        self.assertEqual(result["total_test_cases"], 2)
        self.assertEqual(result["score"], 50.0)

    def test_07_special_judge_tolerance(self):
        """7. Floating point special judge within 1e-5 tolerance returns ACCEPTED."""
        code = """def solve(a: float, b: float) -> float:
    return a / b
"""
        test_cases = [
            {"id": 801, "input_data": "a = 10.0, b = 3.0", "expected_output": "3.3333333333", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=8,
            language="python",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000,
            is_special_judge=True
        )
        self.assertEqual(result["verdict"], "ACCEPTED")

    def test_08_static_analysis_security_block(self):
        """8. Malicious code attempting os.system is flagged and blocked as SYSTEM_ERROR."""
        malicious_code = """import os
class Solution:
    def twoSum(self, nums, target):
        os.system("rm -rf /")
        return [0, 1]
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=malicious_code,
            test_cases=test_cases
        )
        self.assertEqual(result["verdict"], "SYSTEM_ERROR")
        self.assertIn("Security Violation", result["error_message"])

    def test_09_python_syntax_error(self):
        """9. A Python syntax error returns COMPILATION_ERROR."""
        bad_syntax = """def invalid_python(:
    return 42
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="python",
            source_code=bad_syntax,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "COMPILATION_ERROR")
        self.assertIn("SyntaxError", result.get("compile_output", "") or result.get("error_message", ""))

    def test_10_cpp_accepted(self):
        """10. A valid C++ solution returns ACCEPTED."""
        code = """#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < (int)nums.size(); ++i) {
            int comp = target - nums[i];
            if (seen.count(comp)) {
                return {seen[comp], i};
            }
            seen[nums[i]] = i;
        }
        return {};
    }
};
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="cpp",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "ACCEPTED")

    def test_11_cpp_wrong_answer(self):
        """11. A compiled C++ program with wrong output returns WRONG_ANSWER."""
        code = """#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        return {999, 999};
    }
};
"""
        test_cases = [
            {"id": 1, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="cpp",
            source_code=code,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "WRONG_ANSWER")

    def test_12_standalone_cpp_main_compilation_error(self):
        """12. A standalone C++ program with syntax error returns COMPILATION_ERROR."""
        bad_cpp = """#include <iostream>
int main() {
    this_is_an_undefined_token;;;
    return 0;
}
"""
        test_cases = [
            {"id": 1, "input_data": "10 20", "expected_output": "30", "is_sample": True}
        ]
        result = self.sandbox.execute_code(
            problem_id=1,
            language="cpp",
            source_code=bad_cpp,
            test_cases=test_cases,
            time_limit_ms=2000
        )
        self.assertEqual(result["verdict"], "COMPILATION_ERROR")

if __name__ == "__main__":
    unittest.main()

