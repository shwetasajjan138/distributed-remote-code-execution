"""
Authoritative Problem and Test Case Seed Data
----------------------------------------------
Provides initial database seeding for all 8 algorithmic problems and their
authoritative public & hidden test cases.
"""

from typing import List, Dict, Any

SEED_PROBLEMS: List[Dict[str, Any]] = [
    {
        "id": 1,
        "title": "1. Two Sum",
        "slug": "two-sum",
        "difficulty": "Easy",
        "category": "Arrays & Hashing",
        "tags": ["Array", "Hash Table"],
        "acceptance_rate": 51.4,
        "time_limit_ms": 1000,
        "memory_limit_mb": 256,
        "is_special_judge": 0,
        "special_judge_script": None,
        "description": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.\n\n### Example 1:\n```\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]\n```\n\n### Example 2:\n```\nInput: nums = [3,2,4], target = 6\nOutput: [1,2]\n```\n\n### Constraints:\n* 2 <= nums.length <= 10^4\n* -10^9 <= nums[i] <= 10^9\n* Only one valid answer exists.",
        "starter_templates": {
            "python": "class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            diff = target - num\n            if diff in seen:\n                return [seen[diff], i]\n            seen[num] = i\n        return []",
            "cpp": "#include <vector>\n#include <unordered_map>\nclass Solution {\npublic:\n    std::vector<int> twoSum(std::vector<int>& nums, int target) {\n        std::unordered_map<int, int> map;\n        for (int i = 0; i < nums.size(); i++) {\n            int diff = target - nums[i];\n            if (map.count(diff)) return {map[diff], i};\n            map[nums[i]] = i;\n        }\n        return {};\n    }\n};",
            "java": "import java.util.HashMap;\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        HashMap<Integer, Integer> map = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int diff = target - nums[i];\n            if (map.containsKey(diff)) return new int[] { map.get(diff), i };\n            map.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}",
            "javascript": "var twoSum = function(nums, target) {\n    const map = new Map();\n    for (let i = 0; i < nums.length; i++) {\n        const diff = target - nums[i];\n        if (map.has(diff)) return [map.get(diff), i];\n        map.set(nums[i], i);\n    }\n    return [];\n};"
        },
        "test_cases": [
            {"id": 101, "input_data": "nums = [2,7,11,15], target = 9", "expected_output": "[0, 1]", "is_sample": 1},
            {"id": 102, "input_data": "nums = [3,2,4], target = 6", "expected_output": "[1, 2]", "is_sample": 1},
            {"id": 103, "input_data": "nums = [3,3], target = 6", "expected_output": "[0, 1]", "is_sample": 1},
            {"id": 104, "input_data": "nums = [-1,-2,-3,-4,-5], target = -8", "expected_output": "[2, 4]", "is_sample": 0},
            {"id": 105, "input_data": "nums = [0,4,3,0], target = 0", "expected_output": "[0, 3]", "is_sample": 0},
            {"id": 106, "input_data": "nums = [1,5,9,11,15,20], target = 26", "expected_output": "[1, 5]", "is_sample": 0},
            {"id": 107, "input_data": "nums = [1000000, 500000, 500000], target = 1000000", "expected_output": "[1, 2]", "is_sample": 0},
            {"id": 108, "input_data": "nums = [-10, 20, 35, 80], target = 25", "expected_output": "[0, 2]", "is_sample": 0},
            {"id": 109, "input_data": "nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], target = 19", "expected_output": "[8, 9]", "is_sample": 0},
            {"id": 110, "input_data": "nums = [5, 75, 25], target = 100", "expected_output": "[1, 2]", "is_sample": 0}
        ]
    },
    {
        "id": 2,
        "title": "2. Valid Parentheses",
        "slug": "valid-parentheses",
        "difficulty": "Easy",
        "category": "Stack",
        "tags": ["String", "Stack"],
        "acceptance_rate": 40.8,
        "time_limit_ms": 1000,
        "memory_limit_mb": 128,
        "is_special_judge": 0,
        "special_judge_script": None,
        "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.\n\nAn input string is valid if:\n1. Open brackets must be closed by the same type of brackets.\n2. Open brackets must be closed in the correct order.\n3. Every close bracket has a corresponding open bracket of the same type.",
        "starter_templates": {
            "python": "class Solution:\n    def isValid(self, s: str) -> bool:\n        stack = []\n        mapping = {\")\": \"(\", \"}\": \"{\", \"]\": \"[\"}\n        for char in s:\n            if char in mapping:\n                top = stack.pop() if stack else '#'\n                if mapping[char] != top: return False\n            else:\n                stack.append(char)\n        return not stack",
            "cpp": "#include <string>\n#include <stack>\nclass Solution {\npublic:\n    bool isValid(std::string s) {\n        std::stack<char> st;\n        for (char c : s) {\n            if (c == '(' || c == '{' || c == '[') st.push(c);\n            else {\n                if (st.empty()) return false;\n                char top = st.top(); st.pop();\n                if ((c == ')' && top != '(') || (c == '}' && top != '{') || (c == ']' && top != '[')) return false;\n            }\n        }\n        return st.empty();\n    }\n};",
            "java": "import java.util.Stack;\nclass Solution {\n    public boolean isValid(String s) {\n        Stack<Character> stack = new Stack<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(' || c == '{' || c == '[') stack.push(c);\n            else {\n                if (stack.isEmpty()) return false;\n                char top = stack.pop();\n                if (c == ')' && top != '(') return false;\n                if (c == '}' && top != '{') return false;\n                if (c == ']' && top != '[') return false;\n            }\n        }\n        return stack.isEmpty();\n    }\n}",
            "javascript": "var isValid = function(s) {\n    const stack = [];\n    const map = { ')': '(', '}': '{', ']': '[' };\n    for (let char of s) {\n        if (char in map) {\n            if (stack.pop() !== map[char]) return false;\n        } else {\n            stack.push(char);\n        }\n    }\n    return stack.length === 0;\n};"
        },
        "test_cases": [
            {"id": 201, "input_data": "s = \"()\"", "expected_output": "true", "is_sample": 1},
            {"id": 202, "input_data": "s = \"()[]{}\"", "expected_output": "true", "is_sample": 1},
            {"id": 203, "input_data": "s = \"(]\"", "expected_output": "false", "is_sample": 1},
            {"id": 204, "input_data": "s = \"([{}])\"", "expected_output": "true", "is_sample": 0},
            {"id": 205, "input_data": "s = \"(((\"", "expected_output": "false", "is_sample": 0},
            {"id": 206, "input_data": "s = \")))\"", "expected_output": "false", "is_sample": 0},
            {"id": 207, "input_data": "s = \"{[()]}\"", "expected_output": "true", "is_sample": 0},
            {"id": 208, "input_data": "s = \"([)]\"", "expected_output": "false", "is_sample": 0},
            {"id": 209, "input_data": "s = \"{[]}\"", "expected_output": "true", "is_sample": 0},
            {"id": 210, "input_data": "s = \"((\"", "expected_output": "false", "is_sample": 0}
        ]
    },
    {
        "id": 4,
        "title": "4. Container With Most Water",
        "slug": "container-with-most-water",
        "difficulty": "Medium",
        "category": "Two Pointers",
        "tags": ["Array", "Two Pointers", "Greedy"],
        "acceptance_rate": 54.3,
        "time_limit_ms": 1500,
        "memory_limit_mb": 256,
        "is_special_judge": 0,
        "special_judge_script": None,
        "description": "Given n non-negative integers representing an elevation map where the width of each bar is 1, return the maximum area of water a container can store.",
        "starter_templates": {
            "python": "class Solution:\n    def maxArea(self, height: list[int]) -> int:\n        l, r = 0, len(height) - 1\n        max_w = 0\n        while l < r:\n            max_w = max(max_w, min(height[l], height[r]) * (r - l))\n            if height[l] < height[r]: l += 1\n            else: r -= 1\n        return max_w",
            "cpp": "#include <vector>\n#include <algorithm>\nclass Solution {\npublic:\n    int maxArea(std::vector<int>& height) {\n        int l = 0, r = height.size() - 1, max_w = 0;\n        while (l < r) {\n            max_w = std::max(max_w, std::min(height[l], height[r]) * (r - l));\n            if (height[l] < height[r]) l++;\n            else r--;\n        }\n        return max_w;\n    }\n};",
            "java": "class Solution {\n    public int maxArea(int[] height) {\n        int l = 0, r = height.length - 1, maxW = 0;\n        while (l < r) {\n            maxW = Math.max(maxW, Math.min(height[l], height[r]) * (r - l));\n            if (height[l] < height[r]) l++;\n            else r--;\n        }\n        return maxW;\n    }\n}",
            "javascript": "var maxArea = function(height) {\n    let l = 0, r = height.length - 1, max = 0;\n    while (l < r) {\n        max = Math.max(max, Math.min(height[l], height[r]) * (r - l));\n        if (height[l] < height[r]) l++;\n        else r--;\n    }\n    return max;\n};"
        },
        "test_cases": [
            {"id": 401, "input_data": "height = [1,8,6,2,5,4,8,3,7]", "expected_output": "49", "is_sample": 1},
            {"id": 402, "input_data": "height = [1,1]", "expected_output": "1", "is_sample": 1},
            {"id": 403, "input_data": "height = [4,3,2,1,4]", "expected_output": "16", "is_sample": 1},
            {"id": 404, "input_data": "height = [1,2,1]", "expected_output": "2", "is_sample": 0},
            {"id": 405, "input_data": "height = [2,3,4,5,18,17,6]", "expected_output": "17", "is_sample": 0},
            {"id": 406, "input_data": "height = [10,9,8,7,6,5,4,3,2,1]", "expected_output": "25", "is_sample": 0},
            {"id": 407, "input_data": "height = [1,2,4,3]", "expected_output": "4", "is_sample": 0},
            {"id": 408, "input_data": "height = [0,2]", "expected_output": "0", "is_sample": 0},
            {"id": 409, "input_data": "height = [1,1,1,1,1]", "expected_output": "4", "is_sample": 0},
            {"id": 410, "input_data": "height = [100,10,10,100]", "expected_output": "300", "is_sample": 0}
        ]
    },
    {
        "id": 5,
        "title": "5. Maximum Subarray (Kadane's)",
        "slug": "maximum-subarray",
        "difficulty": "Medium",
        "category": "Dynamic Programming",
        "tags": ["Array", "Divide and Conquer", "Dynamic Programming"],
        "acceptance_rate": 50.3,
        "time_limit_ms": 1000,
        "memory_limit_mb": 128,
        "is_special_judge": 0,
        "special_judge_script": None,
        "description": "Given an integer array nums, find the subarray with the largest sum, and return its sum.",
        "starter_templates": {
            "python": "class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        max_sum = nums[0]\n        cur_sum = 0\n        for n in nums:\n            cur_sum = max(n, cur_sum + n)\n            max_sum = max(max_sum, cur_sum)\n        return max_sum",
            "cpp": "#include <vector>\n#include <algorithm>\nclass Solution {\npublic:\n    int maxSubArray(std::vector<int>& nums) {\n        int max_s = nums[0], cur_s = 0;\n        for (int n : nums) {\n            cur_s = std::max(n, cur_s + n);\n            max_s = std::max(max_s, cur_s);\n        }\n        return max_s;\n    }\n};",
            "java": "class Solution {\n    public int maxSubArray(int[] nums) {\n        int maxS = nums[0], curS = 0;\n        for (int n : nums) {\n            curS = Math.max(n, curS + n);\n            maxS = Math.max(maxS, curS);\n        }\n        return maxS;\n    }\n}",
            "javascript": "var maxSubArray = function(nums) {\n    let max = nums[0], cur = 0;\n    for (let n of nums) {\n        cur = Math.max(n, cur + n);\n        max = Math.max(max, cur);\n    }\n    return max;\n};"
        },
        "test_cases": [
            {"id": 501, "input_data": "nums = [-2,1,-3,4,-1,2,1,-5,4]", "expected_output": "6", "is_sample": 1},
            {"id": 502, "input_data": "nums = [1]", "expected_output": "1", "is_sample": 1},
            {"id": 503, "input_data": "nums = [5,4,-1,7,8]", "expected_output": "23", "is_sample": 1},
            {"id": 504, "input_data": "nums = [-1,-2,-3,-4]", "expected_output": "-1", "is_sample": 0},
            {"id": 505, "input_data": "nums = [0,0,0,0]", "expected_output": "0", "is_sample": 0},
            {"id": 506, "input_data": "nums = [-2,-1]", "expected_output": "-1", "is_sample": 0},
            {"id": 507, "input_data": "nums = [1,2,3,4,5]", "expected_output": "15", "is_sample": 0},
            {"id": 508, "input_data": "nums = [-5,10,-5,10,-5]", "expected_output": "15", "is_sample": 0},
            {"id": 509, "input_data": "nums = [100,-50,100]", "expected_output": "150", "is_sample": 0},
            {"id": 510, "input_data": "nums = [-1000, 2000, -500, 3000]", "expected_output": "4500", "is_sample": 0}
        ]
    },
    {
        "id": 6,
        "title": "6. Coin Change",
        "slug": "coin-change",
        "difficulty": "Medium",
        "category": "Dynamic Programming",
        "tags": ["Array", "Dynamic Programming"],
        "acceptance_rate": 42.5,
        "time_limit_ms": 1500,
        "memory_limit_mb": 256,
        "is_special_judge": 0,
        "special_judge_script": None,
        "description": "You are given an integer array coins and an integer amount. Return the fewest number of coins needed to make up that amount, or -1 if impossible.",
        "starter_templates": {
            "python": "class Solution:\n    def coinChange(self, coins: list[int], amount: int) -> int:\n        dp = [amount + 1] * (amount + 1)\n        dp[0] = 0\n        for a in range(1, amount + 1):\n            for c in coins:\n                if a - c >= 0:\n                    dp[a] = min(dp[a], 1 + dp[a - c])\n        return dp[amount] if dp[amount] != amount + 1 else -1",
            "cpp": "#include <vector>\n#include <algorithm>\nclass Solution {\npublic:\n    int coinChange(std::vector<int>& coins, int amount) {\n        std::vector<int> dp(amount + 1, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) {\n                if (a - c >= 0) dp[a] = std::min(dp[a], 1 + dp[a - c]);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n};",
            "java": "import java.util.Arrays;\nclass Solution {\n    public int coinChange(int[] coins, int amount) {\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) {\n                if (a - c >= 0) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n}",
            "javascript": "var coinChange = function(coins, amount) {\n    const dp = Array(amount + 1).fill(amount + 1);\n    dp[0] = 0;\n    for (let a = 1; a <= amount; a++) {\n        for (let c of coins) {\n            if (a - c >= 0) dp[a] = Math.min(dp[a], 1 + dp[a - c]);\n        }\n    }\n    return dp[amount] > amount ? -1 : dp[amount];\n};"
        },
        "test_cases": [
            {"id": 601, "input_data": "coins = [1,2,5], amount = 11", "expected_output": "3", "is_sample": 1},
            {"id": 602, "input_data": "coins = [2], amount = 3", "expected_output": "-1", "is_sample": 1},
            {"id": 603, "input_data": "coins = [1], amount = 0", "expected_output": "0", "is_sample": 1},
            {"id": 604, "input_data": "coins = [186,419,83,408], amount = 6249", "expected_output": "20", "is_sample": 0},
            {"id": 605, "input_data": "coins = [1,3,4,5], amount = 7", "expected_output": "2", "is_sample": 0},
            {"id": 606, "input_data": "coins = [2,5,10], amount = 15", "expected_output": "2", "is_sample": 0},
            {"id": 607, "input_data": "coins = [3,7], amount = 5", "expected_output": "-1", "is_sample": 0},
            {"id": 608, "input_data": "coins = [1], amount = 1000", "expected_output": "1000", "is_sample": 0},
            {"id": 609, "input_data": "coins = [2,4,6], amount = 7", "expected_output": "-1", "is_sample": 0},
            {"id": 610, "input_data": "coins = [5,10,25], amount = 100", "expected_output": "4", "is_sample": 0}
        ]
    },
    {
        "id": 8,
        "title": "8. Floating Point Division (Special Judge Mode)",
        "slug": "floating-point-division",
        "difficulty": "Medium",
        "category": "Math / Precision",
        "tags": ["Math", "Precision", "Special Judge"],
        "acceptance_rate": 45.0,
        "time_limit_ms": 1500,
        "memory_limit_mb": 128,
        "is_special_judge": 1,
        "special_judge_script": "import sys\nexp_val = float(expected_output.strip())\nact_val = float(actual_output.strip())\nabs_diff = abs(exp_val - act_val)\nif abs_diff <= 1e-5 or abs_diff / max(1.0, abs(exp_val)) <= 1e-5:\n    sys.exit(0)\nelse:\n    sys.exit(1)",
        "description": "Given two floating point numbers a and b, compute the division a / b. Your answer will be evaluated by a Special Judge Python Evaluator checking whether your output is within 1e-5 relative or absolute error of the expected solution.",
        "starter_templates": {
            "python": "def solve(a: float, b: float) -> float:\n    return a / b\n\nif __name__ == '__main__':\n    print(solve(10.0, 3.0))",
            "cpp": "#include <iostream>\n#include <iomanip>\nint main() {\n    double a = 10.0, b = 3.0;\n    std::cout << std::setprecision(10) << a / b << std::endl;\n    return 0;\n}",
            "java": "public class Solution {\n    public static void main(String[] args) {\n        double a = 10.0, b = 3.0;\n        System.out.printf(\"%.10f\\n\", a / b);\n    }\n}",
            "javascript": "console.log((10 / 3).toFixed(10));"
        },
        "test_cases": [
            {"id": 801, "input_data": "a = 10.0, b = 3.0", "expected_output": "3.3333333333", "is_sample": 1},
            {"id": 802, "input_data": "a = 1.0, b = 2.0", "expected_output": "0.5000000000", "is_sample": 1},
            {"id": 803, "input_data": "a = 22.0, b = 7.0", "expected_output": "3.1428571428", "is_sample": 1},
            {"id": 804, "input_data": "a = 100.0, b = 6.0", "expected_output": "16.6666666666", "is_sample": 0},
            {"id": 805, "input_data": "a = -15.0, b = 4.0", "expected_output": "-3.7500000000", "is_sample": 0},
            {"id": 806, "input_data": "a = 1.0, b = 3.0", "expected_output": "0.3333333333", "is_sample": 0},
            {"id": 807, "input_data": "a = 5.0, b = 2.0", "expected_output": "2.5000000000", "is_sample": 0},
            {"id": 808, "input_data": "a = 1000.0, b = 8.0", "expected_output": "125.0000000000", "is_sample": 0},
            {"id": 809, "input_data": "a = -1.0, b = -3.0", "expected_output": "0.3333333333", "is_sample": 0},
            {"id": 810, "input_data": "a = 999.0, b = 1000.0", "expected_output": "0.9990000000", "is_sample": 0}
        ]
    }
]
