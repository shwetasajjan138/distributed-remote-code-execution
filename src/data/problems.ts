import { Problem } from '../types';

export const PROBLEMS_DATA: Problem[] = [
  {
    id: 1,
    title: '1. Two Sum',
    slug: 'two-sum',
    difficulty: 'Easy',
    category: 'Arrays & Hashing',
    tags: ['Array', 'Hash Table'],
    acceptanceRate: 51.4,
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    status: 'NOT_STARTED',
    description: `Given an array of integers \`nums\` and an integer \`target\`, return *indices of the two numbers such that they add up to \`target\`*.

You may assume that each input would have ***exactly one solution***, and you may not use the same element twice.

You can return the answer in any order.

### Example 1:
\`\`\`
Input: nums = [2,7,11,15], target = 9
Output: [0,1]
Explanation: Because nums[0] + nums[1] == 9, we return [0, 1].
\`\`\`

### Example 2:
\`\`\`
Input: nums = [3,2,4], target = 6
Output: [1,2]
\`\`\`

### Example 3:
\`\`\`
Input: nums = [3,3], target = 6
Output: [0,1]
\`\`\`

### Constraints:
* \`2 <= nums.length <= 10^4\`
* \`-10^9 <= nums[i] <= 10^9\`
* \`-10^9 <= target <= 10^9\`
* **Only one valid answer exists.**`,
    starterTemplates: {
      python: `class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in seen:
                return [seen[diff], i]
            seen[num] = i
        return []
`,
      cpp: `#include <vector>
#include <unordered_map>

class Solution {
public:
    std::vector<int> twoSum(std::vector<int>& nums, int target) {
        std::unordered_map<int, int> map;
        for (int i = 0; i < nums.size(); i++) {
            int diff = target - nums[i];
            if (map.count(diff)) {
                return {map[diff], i};
            }
            map[nums[i]] = i;
        }
        return {};
    }
};
`,
      java: `import java.util.HashMap;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        HashMap<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int diff = target - nums[i];
            if (map.containsKey(diff)) {
                return new int[] { map.get(diff), i };
            }
            map.put(nums[i], i);
        }
        return new int[]{};
    }
}
`,
      rust: `use std::collections::HashMap;

impl Solution {
    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        let mut map = HashMap::new();
        for (i, &num) in nums.iter().enumerate() {
            let diff = target - num;
            if let Some(&prev) = map.get(&diff) {
                return vec![prev as i32, i as i32];
            }
            map.insert(num, i);
        }
        vec![]
    }
}
`,
      go: `package main

func twoSum(nums []int, target int) []int {
    seen := make(map[int]int)
    for i, num := range nums {
        diff := target - num
        if prev, ok := seen[diff]; ok {
            return []int{prev, i}
        }
        seen[num] = i
    }
    return nil
}
`,
      javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
var twoSum = function(nums, target) {
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
        const diff = target - nums[i];
        if (map.has(diff)) {
            return [map.get(diff), i];
        }
        map.set(nums[i], i);
    }
    return [];
};
`
    },
    sampleTestCases: [
      { id: 101, problemId: 1, inputData: 'nums = [2,7,11,15], target = 9', expectedOutput: '[0, 1]', isSample: true },
      { id: 102, problemId: 1, inputData: 'nums = [3,2,4], target = 6', expectedOutput: '[1, 2]', isSample: true },
      { id: 103, problemId: 1, inputData: 'nums = [3,3], target = 6', expectedOutput: '[0, 1]', isSample: true },
      { id: 104, problemId: 1, inputData: 'nums = [-1,-2,-3,-4,-5], target = -8', expectedOutput: '[2, 4]', isSample: false },
      { id: 105, problemId: 1, inputData: 'nums = [0,4,3,0], target = 0', expectedOutput: '[0, 3]', isSample: false },
      { id: 106, problemId: 1, inputData: 'nums = [1,5,9,11,15,20], target = 26', expectedOutput: '[1, 5]', isSample: false },
      { id: 107, problemId: 1, inputData: 'nums = [1000000, 500000, 500000], target = 1000000', expectedOutput: '[1, 2]', isSample: false },
      { id: 108, problemId: 1, inputData: 'nums = [-10, 20, 35, 80], target = 25', expectedOutput: '[0, 2]', isSample: false },
      { id: 109, problemId: 1, inputData: 'nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], target = 19', expectedOutput: '[8, 9]', isSample: false },
      { id: 110, problemId: 1, inputData: 'nums = [5, 75, 25], target = 100', expectedOutput: '[1, 2]', isSample: false }
    ]
  },
  {
    id: 2,
    title: '2. Valid Parentheses',
    slug: 'valid-parentheses',
    difficulty: 'Easy',
    category: 'Stack',
    tags: ['String', 'Stack'],
    acceptanceRate: 40.8,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    status: 'NOT_STARTED',
    description: `Given a string \`s\` containing just the characters \`'(' \`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

### Example 1:
\`\`\`
Input: s = "()"
Output: true
\`\`\`

### Example 2:
\`\`\`
Input: s = "()[]{}"
Output: true
\`\`\`

### Example 3:
\`\`\`
Input: s = "(]"
Output: false
\`\`\`

### Constraints:
* \`1 <= s.length <= 10^4\`
* \`s\` consists of parentheses only \`()[]{}\`.`,
    starterTemplates: {
      python: `class Solution:
    def isValid(self, s: str) -> bool:
        stack = []
        mapping = {")": "(", "}": "{", "]": "["}
        for char in s:
            if char in mapping:
                top = stack.pop() if stack else '#'
                if mapping[char] != top:
                    return False
            else:
                stack.append(char)
        return not stack
`,
      cpp: `#include <string>
#include <stack>

class Solution {
public:
    bool isValid(std::string s) {
        std::stack<char> st;
        for (char c : s) {
            if (c == '(' || c == '{' || c == '[') {
                st.push(c);
            } else {
                if (st.empty()) return false;
                char top = st.top();
                if ((c == ')' && top != '(') ||
                    (c == '}' && top != '{') ||
                    (c == ']' && top != '[')) return false;
                st.pop();
            }
        }
        return st.empty();
    }
};
`,
      java: `import java.util.Stack;

class Solution {
    public boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '{' || c == '[') {
                stack.push(c);
            } else {
                if (stack.isEmpty()) return false;
                char top = stack.pop();
                if (c == ')' && top != '(') return false;
                if (c == '}' && top != '{') return false;
                if (c == ']' && top != '[') return false;
            }
        }
        return stack.isEmpty();
    }
}
`,
      rust: `impl Solution {
    pub fn is_valid(s: String) -> bool {
        let mut stack = Vec::new();
        for c in s.chars() {
            match c {
                '(' | '{' | '[' => stack.push(c),
                ')' => if stack.pop() != Some('(') { return false; },
                '}' => if stack.pop() != Some('{') { return false; },
                ']' => if stack.pop() != Some('[') { return false; },
                _ => return false,
            }
        }
        stack.is_empty()
    }
}
`,
      go: `package main

func isValid(s string) bool {
    var stack []rune
    pairs := map[rune]rune{')': '(', '}': '{', ']': '['}
    for _, char := range s {
        if match, found := pairs[char]; found {
            if len(stack) == 0 || stack[len(stack)-1] != match {
                return false
            }
            stack = stack[:len(stack)-1]
        } else {
            stack = append(stack, char)
        }
    }
    return len(stack) == 0
}
`,
      javascript: `/**
 * @param {string} s
 * @return {boolean}
 */
var isValid = function(s) {
    const stack = [];
    const map = { ')': '(', '}': '{', ']': '[' };
    for (let char of s) {
        if (char in map) {
            if (stack.pop() !== map[char]) return false;
        } else {
            stack.push(char);
        }
    }
    return stack.length === 0;
};
`
    },
    sampleTestCases: [
      { id: 201, problemId: 2, inputData: 's = "()"', expectedOutput: 'true', isSample: true },
      { id: 202, problemId: 2, inputData: 's = "()[]{}"', expectedOutput: 'true', isSample: true },
      { id: 203, problemId: 2, inputData: 's = "(]"', expectedOutput: 'false', isSample: true },
      { id: 204, problemId: 2, inputData: 's = "([{}])"', expectedOutput: 'true', isSample: false },
      { id: 205, problemId: 2, inputData: 's = "((("', expectedOutput: 'false', isSample: false },
      { id: 206, problemId: 2, inputData: 's = ")))"', expectedOutput: 'false', isSample: false },
      { id: 207, problemId: 2, inputData: 's = "{[()]}"', expectedOutput: 'true', isSample: false },
      { id: 208, problemId: 2, inputData: 's = "([)]"', expectedOutput: 'false', isSample: false },
      { id: 209, problemId: 2, inputData: 's = "{[]}"', expectedOutput: 'true', isSample: false },
      { id: 210, problemId: 2, inputData: 's = "(("', expectedOutput: 'false', isSample: false }
    ]
  },
  {
    id: 3,
    title: '3. Reverse Linked List',
    slug: 'reverse-linked-list',
    difficulty: 'Easy',
    category: 'Linked List',
    tags: ['Linked List', 'Recursion'],
    acceptanceRate: 74.2,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    status: 'NOT_STARTED',
    description: `Given the head of a singly linked list, reverse the list, and return *the reversed list*.

### Example 1:
\`\`\`
Input: head = [1,2,3,4,5]
Output: [5,4,3,2,1]
\`\`\`

### Example 2:
\`\`\`
Input: head = [1,2]
Output: [2,1]
\`\`\`

### Example 3:
\`\`\`
Input: head = []
Output: []
\`\`\`

### Constraints:
* The number of nodes in the list is in the range \`[0, 5000]\`.
* \`-5000 <= Node.val <= 5000\``,
    starterTemplates: {
      python: `# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev = None
        curr = head
        while curr:
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt
        return prev
`,
      cpp: `class Solution {
public:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;
        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
};
`,
      java: `class Solution {
    public ListNode reverseList(ListNode head) {
        ListNode prev = null;
        ListNode curr = head;
        while (curr != null) {
            ListNode nextTemp = curr.next;
            curr.next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }
}
`,
      rust: `impl Solution {
    pub fn reverse_list(head: Option<Box<ListNode>>) -> Option<Box<ListNode>> {
        let mut prev = None;
        let mut curr = head;
        while let Some(mut node) = curr {
            curr = node.next.take();
            node.next = prev;
            prev = Some(node);
        }
        prev
    }
}
`,
      go: `package main

func reverseList(head *ListNode) *ListNode {
    var prev *ListNode
    curr := head
    for curr != nil {
        nextTemp := curr.Next
        curr.Next = prev
        prev = curr
        curr = nextTemp
    }
    return prev
}
`,
      javascript: `/**
 * Definition for singly-linked list.
 * function ListNode(val, next) {
 *     this.val = (val===undefined ? 0 : val)
 *     this.next = (next===undefined ? null : next)
 * }
 */
var reverseList = function(head) {
    let prev = null;
    let curr = head;
    while (curr) {
        let next = curr.next;
        curr.next = prev;
        prev = curr;
        curr = next;
    }
    return prev;
};
`
    },
    sampleTestCases: [
      { id: 301, problemId: 3, inputData: 'head = [1,2,3,4,5]', expectedOutput: '[5,4,3,2,1]', isSample: true },
      { id: 302, problemId: 3, inputData: 'head = [1,2]', expectedOutput: '[2,1]', isSample: true },
      { id: 303, problemId: 3, inputData: 'head = []', expectedOutput: '[]', isSample: true },
      { id: 304, problemId: 3, inputData: 'head = [10]', expectedOutput: '[10]', isSample: false },
      { id: 305, problemId: 3, inputData: 'head = [9,8,7,6]', expectedOutput: '[6,7,8,9]', isSample: false },
      { id: 306, problemId: 3, inputData: 'head = [-5,0,5]', expectedOutput: '[5,0,-5]', isSample: false },
      { id: 307, problemId: 3, inputData: 'head = [1,1,1,1]', expectedOutput: '[1,1,1,1]', isSample: false },
      { id: 308, problemId: 3, inputData: 'head = [100,200,300]', expectedOutput: '[300,200,100]', isSample: false },
      { id: 309, problemId: 3, inputData: 'head = [0]', expectedOutput: '[0]', isSample: false },
      { id: 310, problemId: 3, inputData: 'head = [1,2,3,4,5,6,7,8,9]', expectedOutput: '[9,8,7,6,5,4,3,2,1]', isSample: false }
    ]
  },
  {
    id: 4,
    title: '4. Container With Most Water',
    slug: 'container-with-most-water',
    difficulty: 'Medium',
    category: 'Two Pointers',
    tags: ['Array', 'Two Pointers', 'Greedy'],
    acceptanceRate: 54.3,
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    status: 'NOT_STARTED',
    description: `You are given an integer array \`height\` of length \`n\`. There are \`n\` vertical lines drawn such that the two endpoints of the \`i-th\` line are \`(i, 0)\` and \`(i, height[i])\`.

Find two lines that together with the x-axis form a container, such that the container contains the most water.

Return *the maximum amount of water a container can store*.

### Example 1:
\`\`\`
Input: height = [1,8,6,2,5,4,8,3,7]
Output: 49
Explanation: The vertical lines are represented by array [1,8,6,2,5,4,8,3,7]. In this case, max area of water the container can contain is 49.
\`\`\`

### Example 2:
\`\`\`
Input: height = [1,1]
Output: 1
\`\`\`

### Constraints:
* \`n == height.length\`
* \`2 <= n <= 10^5\`
* \`0 <= height[i] <= 10^4\``,
    starterTemplates: {
      python: `class Solution:
    def maxArea(self, height: list[int]) -> int:
        l, r = 0, len(height) - 1
        max_water = 0
        while l < r:
            w = r - l
            h = min(height[l], height[r])
            max_water = max(max_water, w * h)
            if height[l] < height[r]:
                l += 1
            else:
                r -= 1
        return max_water
`,
      cpp: `#include <vector>
#include <algorithm>

class Solution {
public:
    int maxArea(std::vector<int>& height) {
        int l = 0, r = height.size() - 1;
        int max_water = 0;
        while (l < r) {
            int w = r - l;
            int h = std::min(height[l], height[r]);
            max_water = std::max(max_water, w * h);
            if (height[l] < height[r]) l++;
            else r--;
        }
        return max_water;
    }
};
`,
      java: `class Solution {
    public int maxArea(int[] height) {
        int l = 0, r = height.length - 1;
        int maxWater = 0;
        while (l < r) {
            int w = r - l;
            int h = Math.min(height[l], height[r]);
            maxWater = Math.max(maxWater, w * h);
            if (height[l] < height[r]) l++;
            else r--;
        }
        return maxWater;
    }
}
`,
      rust: `use std::cmp;

impl Solution {
    pub fn max_area(height: Vec<i32>) -> i32 {
        let (mut l, mut r) = (0, height.len() - 1);
        let mut max_water = 0;
        while l < r {
            let w = (r - l) as i32;
            let h = cmp::min(height[l], height[r]);
            max_water = cmp::max(max_water, w * h);
            if height[l] < height[r] { l += 1; }
            else { r -= 1; }
        }
        max_water
    }
}
`,
      go: `package main

func maxArea(height []int) int {
    l, r := 0, len(height)-1
    maxWater := 0
    for l < r {
        w := r - l
        h := height[l]
        if height[r] < h {
            h = height[r]
        }
        area := w * h
        if area > maxWater {
            maxWater = area
        }
        if height[l] < height[r] {
            l++
        } else {
            r--
        }
    }
    return maxWater
}
`,
      javascript: `/**
 * @param {number[]} height
 * @return {number}
 */
var maxArea = function(height) {
    let l = 0, r = height.length - 1;
    let max = 0;
    while (l < r) {
        const area = Math.min(height[l], height[r]) * (r - l);
        max = Math.max(max, area);
        if (height[l] < height[r]) l++;
        else r--;
    }
    return max;
};
`
    },
    sampleTestCases: [
      { id: 401, problemId: 4, inputData: 'height = [1,8,6,2,5,4,8,3,7]', expectedOutput: '49', isSample: true },
      { id: 402, problemId: 4, inputData: 'height = [1,1]', expectedOutput: '1', isSample: true },
      { id: 403, problemId: 4, inputData: 'height = [4,3,2,1,4]', expectedOutput: '16', isSample: true },
      { id: 404, problemId: 4, inputData: 'height = [1,2,1]', expectedOutput: '2', isSample: false },
      { id: 405, problemId: 4, inputData: 'height = [2,3,4,5,18,17,6]', expectedOutput: '17', isSample: false },
      { id: 406, problemId: 4, inputData: 'height = [10,9,8,7,6,5,4,3,2,1]', expectedOutput: '25', isSample: false },
      { id: 407, problemId: 4, inputData: 'height = [1,2,4,3]', expectedOutput: '4', isSample: false },
      { id: 408, problemId: 4, inputData: 'height = [0,2]', expectedOutput: '0', isSample: false },
      { id: 409, problemId: 4, inputData: 'height = [1,1,1,1,1]', expectedOutput: '4', isSample: false },
      { id: 410, problemId: 4, inputData: 'height = [100,10,10,100]', expectedOutput: '300', isSample: false }
    ]
  },
  {
    id: 5,
    title: '5. Maximum Subarray (Kadane\'s)',
    slug: 'maximum-subarray',
    difficulty: 'Medium',
    category: 'Dynamic Programming',
    tags: ['Array', 'Divide and Conquer', 'Dynamic Programming'],
    acceptanceRate: 50.3,
    timeLimitMs: 1000,
    memoryLimitMb: 128,
    status: 'NOT_STARTED',
    description: `Given an integer array \`nums\`, find the subarray with the largest sum, and return *its sum*.

A **subarray** is a contiguous non-empty sequence of elements within an array.

### Example 1:
\`\`\`
Input: nums = [-2,1,-3,4,-1,2,1,-5,4]
Output: 6
Explanation: The subarray [4,-1,2,1] has the largest sum 6.
\`\`\`

### Example 2:
\`\`\`
Input: nums = [1]
Output: 1
\`\`\`

### Example 3:
\`\`\`
Input: nums = [5,4,-1,7,8]
Output: 23
\`\`\`

### Constraints:
* \`1 <= nums.length <= 10^5\`
* \`-10^4 <= nums[i] <= 10^4\``,
    starterTemplates: {
      python: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:
        max_sum = nums[0]
        cur_sum = 0
        for n in nums:
            if cur_sum < 0:
                cur_sum = 0
            cur_sum += n
            max_sum = max(max_sum, cur_sum)
        return max_sum
`,
      cpp: `#include <vector>
#include <algorithm>

class Solution {
public:
    int maxSubArray(std::vector<int>& nums) {
        int max_sum = nums[0];
        int cur_sum = 0;
        for (int n : nums) {
            if (cur_sum < 0) cur_sum = 0;
            cur_sum += n;
            max_sum = std::max(max_sum, cur_sum);
        }
        return max_sum;
    }
};
`,
      java: `class Solution {
    public int maxSubArray(int[] nums) {
        int maxSum = nums[0];
        int curSum = 0;
        for (int n : nums) {
            if (curSum < 0) curSum = 0;
            curSum += n;
            maxSum = Math.max(maxSum, curSum);
        }
        return maxSum;
    }
}
`,
      rust: `use std::cmp;

impl Solution {
    pub fn max_sub_array(nums: Vec<i32>) -> i32 {
        let mut max_sum = nums[0];
        let mut cur_sum = 0;
        for &n in nums.iter() {
            if cur_sum < 0 { cur_sum = 0; }
            cur_sum += n;
            max_sum = cmp::max(max_sum, cur_sum);
        }
        max_sum
    }
}
`,
      go: `package main

func maxSubArray(nums []int) int {
    maxSum := nums[0]
    curSum := 0
    for _, n := range nums {
        if curSum < 0 {
            curSum = 0
        }
        curSum += n
        if curSum > maxSum {
            maxSum = curSum
        }
    }
    return maxSum
}
`,
      javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
var maxSubArray = function(nums) {
    let maxSum = nums[0];
    let curSum = 0;
    for (let n of nums) {
        if (curSum < 0) curSum = 0;
        curSum += n;
        maxSum = Math.max(maxSum, curSum);
    }
    return maxSum;
};
`
    },
    sampleTestCases: [
      { id: 501, problemId: 5, inputData: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', expectedOutput: '6', isSample: true },
      { id: 502, problemId: 5, inputData: 'nums = [1]', expectedOutput: '1', isSample: true },
      { id: 503, problemId: 5, inputData: 'nums = [5,4,-1,7,8]', expectedOutput: '23', isSample: true },
      { id: 504, problemId: 5, inputData: 'nums = [-1,-2,-3,-4]', expectedOutput: '-1', isSample: false },
      { id: 505, problemId: 5, inputData: 'nums = [0,0,0,0]', expectedOutput: '0', isSample: false },
      { id: 506, problemId: 5, inputData: 'nums = [-2,-1]', expectedOutput: '-1', isSample: false },
      { id: 507, problemId: 5, inputData: 'nums = [1,2,3,4,5]', expectedOutput: '15', isSample: false },
      { id: 508, problemId: 5, inputData: 'nums = [-5,10,-5,10,-5]', expectedOutput: '15', isSample: false },
      { id: 509, problemId: 5, inputData: 'nums = [100,-50,100]', expectedOutput: '150', isSample: false },
      { id: 510, problemId: 5, inputData: 'nums = [-1000, 2000, -500, 3000]', expectedOutput: '4500', isSample: false }
    ]
  },
  {
    id: 6,
    title: '6. Coin Change',
    slug: 'coin-change',
    difficulty: 'Medium',
    category: 'Dynamic Programming',
    tags: ['Array', 'Dynamic Programming', 'Breadth-First Search'],
    acceptanceRate: 42.5,
    timeLimitMs: 1500,
    memoryLimitMb: 256,
    status: 'NOT_STARTED',
    description: `You are given an integer array \`coins\` representing coins of different denominations and an integer \`amount\` representing a total amount of money.

Return *the fewest number of coins that you need to make up that amount*. If that amount of money cannot be made up by any combination of the coins, return \`-1\`.

You may assume that you have an infinite number of each kind of coin.

### Example 1:
\`\`\`
Input: coins = [1,2,5], amount = 11
Output: 3
Explanation: 11 = 5 + 5 + 1
\`\`\`

### Example 2:
\`\`\`
Input: coins = [2], amount = 3
Output: -1
\`\`\`

### Example 3:
\`\`\`
Input: coins = [1], amount = 0
Output: 0
\`\`\`

### Constraints:
* \`1 <= coins.length <= 12\`
* \`1 <= coins[i] <= 2^31 - 1\`
* \`0 <= amount <= 10^4\``,
    starterTemplates: {
      python: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        dp = [amount + 1] * (amount + 1)
        dp[0] = 0
        for a in range(1, amount + 1):
            for c in coins:
                if a - c >= 0:
                    dp[a] = min(dp[a], 1 + dp[a - c])
        return dp[amount] if dp[amount] != amount + 1 else -1
`,
      cpp: `#include <vector>
#include <algorithm>

class Solution {
public:
    int coinChange(std::vector<int>& coins, int amount) {
        std::vector<int> dp(amount + 1, amount + 1);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (a - c >= 0) {
                    dp[a] = std::min(dp[a], 1 + dp[a - c]);
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
};
`,
      java: `import java.util.Arrays;

class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (a - c >= 0) {
                    dp[a] = Math.min(dp[a], 1 + dp[a - c]);
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
}
`,
      rust: `use std::cmp;

impl Solution {
    pub fn coin_change(coins: Vec<i32>, amount: i32) -> i32 {
        let amt = amount as usize;
        let mut dp = vec![amount + 1; amt + 1];
        dp[0] = 0;
        for a in 1..=amt {
            for &c in coins.iter() {
                let coin = c as usize;
                if a >= coin {
                    dp[a] = cmp::min(dp[a], 1 + dp[a - coin]);
                }
            }
        }
        if dp[amt] > amount { -1 } else { dp[amt] }
    }
}
`,
      go: `package main

func coinChange(coins []int, amount int) int {
    dp := make([]int, amount+1)
    for i := 1; i <= amount; i++ {
        dp[i] = amount + 1
    }
    dp[0] = 0
    for a := 1; a <= amount; a++ {
        for _, c := range coins {
            if a-c >= 0 {
                if 1+dp[a-c] < dp[a] {
                    dp[a] = 1 + dp[a-c]
                }
            }
        }
    }
    if dp[amount] > amount {
        return -1
    }
    return dp[amount]
}
`,
      javascript: `/**
 * @param {number[]} coins
 * @param {number} amount
 * @return {number}
 */
var coinChange = function(coins, amount) {
    const dp = Array(amount + 1).fill(amount + 1);
    dp[0] = 0;
    for (let a = 1; a <= amount; a++) {
        for (let c of coins) {
            if (a - c >= 0) {
                dp[a] = Math.min(dp[a], 1 + dp[a - c]);
            }
        }
    }
    return dp[amount] > amount ? -1 : dp[amount];
};
`
    },
    sampleTestCases: [
      { id: 601, problemId: 6, inputData: 'coins = [1,2,5], amount = 11', expectedOutput: '3', isSample: true },
      { id: 602, problemId: 6, inputData: 'coins = [2], amount = 3', expectedOutput: '-1', isSample: true },
      { id: 603, problemId: 6, inputData: 'coins = [1], amount = 0', expectedOutput: '0', isSample: true },
      { id: 604, problemId: 6, inputData: 'coins = [186,419,83,408], amount = 6249', expectedOutput: '20', isSample: false },
      { id: 605, problemId: 6, inputData: 'coins = [1,3,4,5], amount = 7', expectedOutput: '2', isSample: false },
      { id: 606, problemId: 6, inputData: 'coins = [2,5,10], amount = 15', expectedOutput: '2', isSample: false },
      { id: 607, problemId: 6, inputData: 'coins = [3,7], amount = 5', expectedOutput: '-1', isSample: false },
      { id: 608, problemId: 6, inputData: 'coins = [1], amount = 1000', expectedOutput: '1000', isSample: false },
      { id: 609, problemId: 6, inputData: 'coins = [2,4,6], amount = 7', expectedOutput: '-1', isSample: false },
      { id: 610, problemId: 6, inputData: 'coins = [5,10,25], amount = 100', expectedOutput: '4', isSample: false }
    ]
  },
  {
    id: 7,
    title: '7. Merge k Sorted Lists',
    slug: 'merge-k-sorted-lists',
    difficulty: 'Hard',
    category: 'Heap / Priority Queue',
    tags: ['Linked List', 'Divide and Conquer', 'Heap'],
    acceptanceRate: 51.2,
    timeLimitMs: 2000,
    memoryLimitMb: 256,
    status: 'NOT_STARTED',
    description: `You are given an array of \`k\` linked-lists \`lists\`, each linked-list is sorted in ascending order.

*Merge all the linked-lists into one sorted linked-list and return it.*

### Example 1:
\`\`\`
Input: lists = [[1,4,5],[1,3,4],[2,6]]
Output: [1,1,2,3,4,4,5,6]
Explanation: The linked-lists are:
[
  1->4->5,
  1->3->4,
  2->6
]
merging them into one sorted list:
1->1->2->3->4->4->5->6
\`\`\`

### Example 2:
\`\`\`
Input: lists = []
Output: []
\`\`\`

### Example 3:
\`\`\`
Input: lists = [[]]
Output: []
\`\`\`

### Constraints:
* \`k == lists.length\`
* \`0 <= k <= 10^4\`
* \`0 <= lists[i].length <= 500\`
* \`-10^4 <= lists[i][j] <= 10^4\`
* \`lists[i]\` is sorted in ascending order.`,
    starterTemplates: {
      python: `import heapq

class Solution:
    def mergeKLists(self, lists: list[Optional[ListNode]]) -> Optional[ListNode]:
        heap = []
        for i, l in enumerate(lists):
            if l:
                heapq.heappush(heap, (l.val, i, l))
        
        dummy = ListNode(0)
        curr = dummy
        while heap:
            val, i, node = heapq.heappop(heap)
            curr.next = node
            curr = curr.next
            if node.next:
                heapq.heappush(heap, (node.next.val, i, node.next))
        return dummy.next
`,
      cpp: `#include <vector>
#include <queue>

class Solution {
public:
    ListNode* mergeKLists(std::vector<ListNode*>& lists) {
        auto cmp = [](ListNode* a, ListNode* b) { return a->val > b->val; };
        std::priority_queue<ListNode*, std::vector<ListNode*>, decltype(cmp)> pq(cmp);
        for (auto l : lists) {
            if (l) pq.push(l);
        }
        ListNode dummy(0);
        ListNode* tail = &dummy;
        while (!pq.empty()) {
            ListNode* node = pq.top();
            pq.pop();
            tail->next = node;
            tail = tail->next;
            if (node->next) pq.push(node->next);
        }
        return dummy.next;
    }
};
`,
      java: `import java.util.PriorityQueue;

class Solution {
    public ListNode mergeKLists(ListNode[] lists) {
        if (lists == null || lists.length == 0) return null;
        PriorityQueue<ListNode> pq = new PriorityQueue<>((a, b) -> a.val - b.val);
        for (ListNode l : lists) {
            if (l != null) pq.add(l);
        }
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        while (!pq.isEmpty()) {
            ListNode node = pq.poll();
            tail.next = node;
            tail = tail.next;
            if (node.next != null) pq.add(node.next);
        }
        return dummy.next;
    }
}
`,
      rust: `use std::collections::BinaryHeap;
use std::cmp::Ordering;

impl Solution {
    pub fn merge_k_lists(lists: Vec<Option<Box<ListNode>>>) -> Option<Box<ListNode>> {
        // Implementation using min heap or divide and conquer
        None
    }
}
`,
      go: `package main

func mergeKLists(lists []*ListNode) *ListNode {
    if len(lists) == 0 {
        return nil
    }
    // Divide and conquer merging
    return nil
}
`,
      javascript: `/**
 * @param {ListNode[]} lists
 * @return {ListNode}
 */
var mergeKLists = function(lists) {
    if (!lists || lists.length === 0) return null;
    const mergeTwo = (l1, l2) => {
        let dummy = new ListNode(0);
        let curr = dummy;
        while (l1 && l2) {
            if (l1.val < l2.val) { curr.next = l1; l1 = l1.next; }
            else { curr.next = l2; l2 = l2.next; }
            curr = curr.next;
        }
        curr.next = l1 || l2;
        return dummy.next;
    };
    while (lists.length > 1) {
        let merged = [];
        for (let i = 0; i < lists.length; i += 2) {
            let l1 = lists[i];
            let l2 = i + 1 < lists.length ? lists[i+1] : null;
            merged.push(mergeTwo(l1, l2));
        }
        lists = merged;
    }
    return lists[0];
};
`
    },
    sampleTestCases: [
      { id: 701, problemId: 7, inputData: 'lists = [[1,4,5],[1,3,4],[2,6]]', expectedOutput: '[1,1,2,3,4,4,5,6]', isSample: true },
      { id: 702, problemId: 7, inputData: 'lists = []', expectedOutput: '[]', isSample: true },
      { id: 703, problemId: 7, inputData: 'lists = [[]]', expectedOutput: '[]', isSample: true },
      { id: 704, problemId: 7, inputData: 'lists = [[1]]', expectedOutput: '[1]', isSample: false },
      { id: 705, problemId: 7, inputData: 'lists = [[-2,-1,0],[1,2,3]]', expectedOutput: '[-2,-1,0,1,2,3]', isSample: false },
      { id: 706, problemId: 7, inputData: 'lists = [[1,3],[2,4],[5,6]]', expectedOutput: '[1,2,3,4,5,6]', isSample: false },
      { id: 707, problemId: 7, inputData: 'lists = [[1,5,9],[2,6,10],[3,7,11]]', expectedOutput: '[1,2,3,5,6,7,9,10,11]', isSample: false },
      { id: 708, problemId: 7, inputData: 'lists = [[100],[50],[75]]', expectedOutput: '[50,75,100]', isSample: false },
      { id: 709, problemId: 7, inputData: 'lists = [[],[1,2],[]]', expectedOutput: '[1,2]', isSample: false },
      { id: 710, problemId: 7, inputData: 'lists = [[1,2,3,4,5]]', expectedOutput: '[1,2,3,4,5]', isSample: false }
    ]
  },
  {
    id: 8,
    title: '8. Floating Point Division (Special Judge Mode)',
    slug: 'floating-point-division',
    difficulty: 'Medium',
    category: 'Math / Precision',
    tags: ['Math', 'Precision', 'Special Judge'],
    acceptanceRate: 45.0,
    timeLimitMs: 1500,
    memoryLimitMb: 128,
    status: 'NOT_STARTED',
    description: `Given two floating point numbers \`a\` and \`b\`, compute the division \`a / b\`. 

Your answer will be evaluated by a **Special Judge Python Evaluator** checking whether your output is within \`1e-5\` relative or absolute error of the true value.

### Example 1:
\`\`\`
Input: a = 10, b = 3
Output: 3.33333333333
Explanation: Evaluated using relative precision check.
\`\`\`

### Example 2:
\`\`\`
Input: a = 1, b = 2
Output: 0.5
\`\`\`

### Constraints:
* \`-10^9 <= a <= 10^9\`
* \`-10^9 <= b <= 10^9\`
* \`b != 0\``,
    starterTemplates: {
      python: `import sys

def solve(a: float, b: float) -> float:
    return a / b

if __name__ == "__main__":
    print(solve(10.0, 3.0))
`,
      cpp: `#include <iostream>
#include <iomanip>

int main() {
    double a = 10.0, b = 3.0;
    std::cout << std::setprecision(10) << a / b << std::endl;
    return 0;
}
`,
      java: `public class Solution {
    public static void main(String[] args) {
        double a = 10.0, b = 3.0;
        System.out.printf("%.10f\n", a / b);
    }
}
`,
      rust: `fn main() {
    let a = 10.0;
    let b = 3.0;
    println!("{:.10}", a / b);
}
`,
      go: `package main
import "fmt"

func main() {
    a, b := 10.0, 3.0
    fmt.Printf("%.10f\n", a/b)
}
`,
      javascript: `console.log((10 / 3).toFixed(10));`
    },
    specialJudgeScript: `# Special Judge python evaluator receiving (input_data, expected_output, actual_output)
exp_val = float(expected_output.strip())
act_val = float(actual_output.strip())
abs_diff = abs(exp_val - act_val)
if abs_diff <= 1e-5 or abs_diff / max(1.0, abs(exp_val)) <= 1e-5:
    sys.exit(0) # ACCEPTED
else:
    sys.exit(1) # WRONG ANSWER`,
    sampleTestCases: [
      { id: 801, problemId: 8, inputData: 'a = 10.0, b = 3.0', expectedOutput: '3.3333333333', isSample: true },
      { id: 802, problemId: 8, inputData: 'a = 1.0, b = 2.0', expectedOutput: '0.5000000000', isSample: true },
      { id: 803, problemId: 8, inputData: 'a = 22.0, b = 7.0', expectedOutput: '3.1428571428', isSample: true },
      { id: 804, problemId: 8, inputData: 'a = 100.0, b = 6.0', expectedOutput: '16.6666666666', isSample: false },
      { id: 805, problemId: 8, inputData: 'a = -15.0, b = 4.0', expectedOutput: '-3.7500000000', isSample: false },
      { id: 806, problemId: 8, inputData: 'a = 1.0, b = 3.0', expectedOutput: '0.3333333333', isSample: false },
      { id: 807, problemId: 8, inputData: 'a = 5.0, b = 2.0', expectedOutput: '2.5000000000', isSample: false },
      { id: 808, problemId: 8, inputData: 'a = 1000.0, b = 8.0', expectedOutput: '125.0000000000', isSample: false },
      { id: 809, problemId: 8, inputData: 'a = -1.0, b = -3.0', expectedOutput: '0.3333333333', isSample: false },
      { id: 810, problemId: 8, inputData: 'a = 999.0, b = 1000.0', expectedOutput: '0.9990000000', isSample: false }
    ]
  }
];
