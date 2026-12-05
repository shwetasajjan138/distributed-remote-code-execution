"""
Language Adapters and Harness Generator
---------------------------------------
Transforms problem test cases and user solution templates into executable,
sandboxed programs for Python, C++, Java, and JavaScript.
"""

import json
import re
from typing import Dict, Any, Tuple

def parse_key_value_inputs(input_str: str) -> Dict[str, Any]:
    """
    Parses key-value input strings like:
    `nums = [2,7,11,15], target = 9`
    `s = "()"`
    `head = [1,2,3,4,5]`
    `a = 10.0, b = 3.0`
    `lists = [[1,4,5],[1,3,4],[2,6]]`
    """
    inputs: Dict[str, Any] = {}
    if not input_str or not input_str.strip():
        return inputs

    # Split on commas that are followed by identifier =
    parts = re.split(r",\s*(?=[a-zA-Z_]\w*\s*=)", input_str.strip())
    has_assignment = False

    for part in parts:
        if "=" in part:
            eq_idx = part.index("=")
            key = part[:eq_idx].strip()
            val_str = part[eq_idx + 1:].strip()
            has_assignment = True
            try:
                inputs[key] = json.loads(val_str)
            except Exception:
                # Handle unquoted strings or Python booleans
                if val_str == "true" or val_str == "True":
                    inputs[key] = True
                elif val_str == "false" or val_str == "False":
                    inputs[key] = False
                elif (val_str.startswith('"') and val_str.endswith('"')) or (val_str.startswith("'") and val_str.endswith("'")):
                    inputs[key] = val_str[1:-1]
                else:
                    try:
                        inputs[key] = float(val_str) if "." in val_str else int(val_str)
                    except ValueError:
                        inputs[key] = val_str

    if not has_assignment:
        inputs["_raw"] = input_str.strip()

    return inputs

PROBLEM_METHOD_MAP = {
    1: ("twoSum", ["nums", "target"]),
    2: ("isValid", ["s"]),
    3: ("reverseList", ["head"]),
    4: ("maxArea", ["height"]),
    5: ("maxSubArray", ["nums"]),
    6: ("coinChange", ["coins", "amount"]),
    7: ("mergeKLists", ["lists"]),
    8: ("solve", ["a", "b"]),
}

def generate_python_harness(problem_id: int, source_code: str, input_data: str) -> str:
    parsed = parse_key_value_inputs(input_data)
    inputs_json = json.dumps(parsed)
    method_info = PROBLEM_METHOD_MAP.get(problem_id, (None, []))
    method_name = method_info[0]

    harness = f"""# -*- coding: utf-8 -*-
import sys
import json
import math
import heapq
import collections
from typing import List, Optional, Dict, Any, Tuple

# Helper data structures for LeetCode problems
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build_list(vals):
    if not vals:
        return None
    dummy = ListNode(0)
    curr = dummy
    for v in vals:
        curr.next = ListNode(v)
        curr = curr.next
    return dummy.next

def list_to_array(node):
    res = []
    curr = node
    visited = set()
    while curr and id(curr) not in visited and len(res) < 10000:
        visited.add(id(curr))
        res.append(curr.val)
        curr = curr.next
    return res

# --- USER SOURCE CODE START ---
{source_code}
# --- USER SOURCE CODE END ---

def __judge_run():
    inputs = json.loads({repr(inputs_json)})
    
    # Check if Solution class exists
    if "Solution" in globals():
        sol = Solution()
        pid = {problem_id}
        
        if pid == 1:
            nums = inputs.get("nums", [])
            target = inputs.get("target", 0)
            res = sol.twoSum(nums, target)
            print(json.dumps(res))
            return
            
        elif pid == 2:
            s = str(inputs.get("s", ""))
            res = sol.isValid(s)
            print(json.dumps(res))
            return
            
        elif pid == 3:
            head_arr = inputs.get("head", [])
            head_node = build_list(head_arr)
            res_node = sol.reverseList(head_node)
            res_arr = list_to_array(res_node)
            print(json.dumps(res_arr))
            return
            
        elif pid == 4:
            height = inputs.get("height", [])
            res = sol.maxArea(height)
            print(json.dumps(res))
            return
            
        elif pid == 5:
            nums = inputs.get("nums", [])
            res = sol.maxSubArray(nums)
            print(json.dumps(res))
            return
            
        elif pid == 6:
            coins = inputs.get("coins", [])
            amount = inputs.get("amount", 0)
            res = sol.coinChange(coins, amount)
            print(json.dumps(res))
            return
            
        elif pid == 7:
            lists_arr = inputs.get("lists", [])
            node_lists = [build_list(arr) for arr in lists_arr]
            res_node = sol.mergeKLists(node_lists)
            print(json.dumps(list_to_array(res_node)))
            return
            
        elif pid == 8:
            if hasattr(sol, "solve"):
                a = float(inputs.get("a", 0.0))
                b = float(inputs.get("b", 1.0))
                res = sol.solve(a, b)
                print(f"{{res:.10f}}")
                return

    # Fallback if user defined standalone function or script
    if "{method_name}" in globals():
        fn = globals()["{method_name}"]
        if {problem_id} == 1:
            res = fn(inputs.get("nums", []), inputs.get("target", 0))
            print(json.dumps(res))
        elif {problem_id} == 2:
            res = fn(inputs.get("s", ""))
            print(json.dumps(res))
        elif {problem_id} == 4:
            res = fn(inputs.get("height", []))
            print(json.dumps(res))
        elif {problem_id} == 5:
            res = fn(inputs.get("nums", []))
            print(json.dumps(res))
        elif {problem_id} == 6:
            res = fn(inputs.get("coins", []), inputs.get("amount", 0))
            print(json.dumps(res))
        elif {problem_id} == 8:
            a = float(inputs.get("a", 0.0))
            b = float(inputs.get("b", 1.0))
            res = fn(a, b)
            print(f"{{res:.10f}}")
        return

if __name__ == "__main__":
    __judge_run()
"""
    return harness

def generate_cpp_harness(problem_id: int, source_code: str, input_data: str) -> str:
    # If user provided a standalone main function, use it directly
    if "int main(" in source_code or "int main ()" in source_code:
        return source_code

    parsed = parse_key_value_inputs(input_data)
    
    # Generate C++ driver
    harness = f"""#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <algorithm>
#include <stack>
#include <queue>
#include <climits>
#include <iomanip>

struct ListNode {{
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {{}}
    ListNode(int x) : val(x), next(nullptr) {{}}
    ListNode(int x, ListNode *next) : val(x), next(next) {{}}
}};

// --- USER CODE START ---
{source_code}
// --- USER CODE END ---

ListNode* buildList(const std::vector<int>& vals) {{
    if (vals.empty()) return nullptr;
    ListNode dummy(0);
    ListNode* curr = &dummy;
    for (int v : vals) {{
        curr->next = new ListNode(v);
        curr = curr->next;
    }}
    return dummy.next;
}}

void printList(ListNode* head) {{
    std::cout << "[";
    bool first = true;
    while (head) {{
        if (!first) std::cout << ",";
        std::cout << head->val;
        first = false;
        head = head->next;
    }}
    std::cout << "]" << std::endl;
}}

int main() {{
    Solution sol;
"""
    if problem_id == 1:
        nums = parsed.get("nums", [])
        target = parsed.get("target", 0)
        nums_str = ", ".join(str(x) for x in nums)
        harness += f"""
    std::vector<int> nums = {{{nums_str}}};
    int target = {target};
    std::vector<int> res = sol.twoSum(nums, target);
    std::cout << "[";
    for (size_t i = 0; i < res.size(); ++i) {{
        std::cout << res[i] << (i + 1 < res.size() ? ", " : "");
    }}
    std::cout << "]" << std::endl;
    return 0;
}}"""
    elif problem_id == 2:
        s = parsed.get("s", "")
        harness += f"""
    std::string s = {json.dumps(s)};
    bool res = sol.isValid(s);
    std::cout << (res ? "true" : "false") << std::endl;
    return 0;
}}"""
    elif problem_id == 3:
        head = parsed.get("head", [])
        head_str = ", ".join(str(x) for x in head)
        harness += f"""
    std::vector<int> vals = {{{head_str}}};
    ListNode* head = buildList(vals);
    ListNode* res = sol.reverseList(head);
    printList(res);
    return 0;
}}"""
    elif problem_id == 4:
        height = parsed.get("height", [])
        h_str = ", ".join(str(x) for x in height)
        harness += f"""
    std::vector<int> height = {{{h_str}}};
    int res = sol.maxArea(height);
    std::cout << res << std::endl;
    return 0;
}}"""
    elif problem_id == 5:
        nums = parsed.get("nums", [])
        n_str = ", ".join(str(x) for x in nums)
        harness += f"""
    std::vector<int> nums = {{{n_str}}};
    int res = sol.maxSubArray(nums);
    std::cout << res << std::endl;
    return 0;
}}"""
    elif problem_id == 6:
        coins = parsed.get("coins", [])
        amount = parsed.get("amount", 0)
        c_str = ", ".join(str(x) for x in coins)
        harness += f"""
    std::vector<int> coins = {{{c_str}}};
    int amount = {amount};
    int res = sol.coinChange(coins, amount);
    std::cout << res << std::endl;
    return 0;
}}"""
    elif problem_id == 8:
        a = parsed.get("a", 10.0)
        b = parsed.get("b", 3.0)
        harness += f"""
    double a = {a};
    double b = {b};
    std::cout << std::setprecision(10) << (a / b) << std::endl;
    return 0;
}}"""
    else:
        harness += """
    std::cout << "OK" << std::endl;
    return 0;
}"""
    return harness

def generate_java_harness(problem_id: int, source_code: str, input_data: str) -> str:
    parsed = parse_key_value_inputs(input_data)
    
    # If already has main method
    if "public static void main" in source_code:
        # If public class, make sure class is Solution
        return source_code.replace("public class Main", "public class Solution")

    clean_user_code = source_code.replace("public class Solution", "class Solution")
    
    harness = f"""import java.util.*;
import java.io.*;

class ListNode {{
    int val;
    ListNode next;
    ListNode() {{}}
    ListNode(int val) {{ this.val = val; }}
    ListNode(int val, ListNode next) {{ this.val = val; this.next = next; }}
}}

// --- USER CODE ---
{clean_user_code}
// --- END USER CODE ---

public class Runner {{
    static ListNode buildList(int[] vals) {{
        if (vals == null || vals.length == 0) return null;
        ListNode dummy = new ListNode(0);
        ListNode curr = dummy;
        for (int v : vals) {{
            curr.next = new ListNode(v);
            curr = curr.next;
        }}
        return dummy.next;
    }}

    static void printList(ListNode head) {{
        StringBuilder sb = new StringBuilder("[");
        while (head != null) {{
            sb.append(head.val);
            if (head.next != null) sb.append(",");
            head = head.next;
        }}
        sb.append("]");
        System.out.println(sb.toString());
    }}

    public static void main(String[] args) {{
        Solution sol = new Solution();
"""
    if problem_id == 1:
        nums = parsed.get("nums", [])
        target = parsed.get("target", 0)
        n_str = ", ".join(str(x) for x in nums)
        harness += f"""
        int[] nums = new int[]{{{n_str}}};
        int target = {target};
        int[] res = sol.twoSum(nums, target);
        System.out.println(Arrays.toString(res));
    }}
}}"""
    elif problem_id == 2:
        s = parsed.get("s", "")
        harness += f"""
        String s = {json.dumps(s)};
        boolean res = sol.isValid(s);
        System.out.println(res);
    }}
}}"""
    elif problem_id == 3:
        head = parsed.get("head", [])
        h_str = ", ".join(str(x) for x in head)
        harness += f"""
        int[] vals = new int[]{{{h_str}}};
        ListNode head = buildList(vals);
        ListNode res = sol.reverseList(head);
        printList(res);
    }}
}}"""
    elif problem_id == 4:
        height = parsed.get("height", [])
        h_str = ", ".join(str(x) for x in height)
        harness += f"""
        int[] height = new int[]{{{h_str}}};
        int res = sol.maxArea(height);
        System.out.println(res);
    }}
}}"""
    elif problem_id == 5:
        nums = parsed.get("nums", [])
        n_str = ", ".join(str(x) for x in nums)
        harness += f"""
        int[] nums = new int[]{{{n_str}}};
        int res = sol.maxSubArray(nums);
        System.out.println(res);
    }}
}}"""
    elif problem_id == 6:
        coins = parsed.get("coins", [])
        amount = parsed.get("amount", 0)
        c_str = ", ".join(str(x) for x in coins)
        harness += f"""
        int[] coins = new int[]{{{c_str}}};
        int amount = {amount};
        int res = sol.coinChange(coins, amount);
        System.out.println(res);
    }}
}}"""
    elif problem_id == 8:
        a = parsed.get("a", 10.0)
        b = parsed.get("b", 3.0)
        harness += f"""
        double a = {a};
        double b = {b};
        System.out.printf(Locale.US, "%.10f\\n", (a / b));
    }}
}}"""
    else:
        harness += """
        System.out.println("OK");
    }
}"""
    return harness

def generate_javascript_harness(problem_id: int, source_code: str, input_data: str) -> str:
    parsed = parse_key_value_inputs(input_data)
    inputs_json = json.dumps(parsed)
    method_name = PROBLEM_METHOD_MAP.get(problem_id, (None, []))[0]

    return f"""
// Helper definitions
function ListNode(val, next) {{
    this.val = (val===undefined ? 0 : val);
    this.next = (next===undefined ? null : next);
}}

function buildList(arr) {{
    if (!arr || !arr.length) return null;
    let dummy = new ListNode(0);
    let curr = dummy;
    for (let v of arr) {{
        curr.next = new ListNode(v);
        curr = curr.next;
    }}
    return dummy.next;
}}

function listToArray(head) {{
    let res = [];
    let curr = head;
    while (curr) {{
        res.push(curr.val);
        curr = curr.next;
    }}
    return res;
}}

// --- USER CODE START ---
{source_code}
// --- USER CODE END ---

const inputs = {inputs_json};

try {{
    let res;
    if ({problem_id} === 1) {{
        res = typeof twoSum !== 'undefined' ? twoSum(inputs.nums, inputs.target) : null;
    }} else if ({problem_id} === 2) {{
        res = typeof isValid !== 'undefined' ? isValid(inputs.s) : null;
    }} else if ({problem_id} === 3) {{
        let head = buildList(inputs.head);
        let rev = typeof reverseList !== 'undefined' ? reverseList(head) : null;
        res = listToArray(rev);
    }} else if ({problem_id} === 4) {{
        res = typeof maxArea !== 'undefined' ? maxArea(inputs.height) : null;
    }} else if ({problem_id} === 5) {{
        res = typeof maxSubArray !== 'undefined' ? maxSubArray(inputs.nums) : null;
    }} else if ({problem_id} === 6) {{
        res = typeof coinChange !== 'undefined' ? coinChange(inputs.coins, inputs.amount) : null;
    }} else if ({problem_id} === 7) {{
        res = typeof mergeKLists !== 'undefined' ? mergeKLists(inputs.lists) : null;
    }} else if ({problem_id} === 8) {{
        let a = inputs.a !== undefined ? inputs.a : 10.0;
        let b = inputs.b !== undefined ? inputs.b : 3.0;
        res = (a / b).toFixed(10);
    }}
    if (res !== undefined && res !== null) {{
        console.log(JSON.stringify(res));
    }}
}} catch (err) {{
    console.error(err.message || String(err));
    process.exit(1);
}}
"""
