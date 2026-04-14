const sharedStarterCode = {
  javascript: `function solve(input) {
  return input.trim();
}

const fs = require("fs");
const input = fs.readFileSync(0, "utf8");
console.log(solve(input));
`,
  python: `def solve(text):
    return text.strip()

if __name__ == "__main__":
    import sys
    data = sys.stdin.read()
    print(solve(data))
`,
  java: `import java.util.*;

public class Main {
  static String solve(String input) {
    return input.trim();
  }

  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in).useDelimiter("\\A");
    String input = sc.hasNext() ? sc.next() : "";
    System.out.println(solve(input));
  }
}
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

string solve(const string& input) {
  string s = input;
  while (!s.empty() && (s.back() == '\n' || s.back() == '\r' || s.back() == ' ')) s.pop_back();
  return s;
}

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  string input((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
  cout << solve(input);
  return 0;
}
`,
  c: `#include <stdio.h>
#include <string.h>

int main() {
  char input[4096];
  size_t len = fread(input, 1, sizeof(input) - 1, stdin);
  input[len] = '\0';
  while (len > 0 && (input[len-1] == '\n' || input[len-1] == '\r' || input[len-1] == ' ')) {
    input[--len] = '\0';
  }
  printf("%s", input);
  return 0;
}
`
};

export const starterProblems = [
  {
    title: "Echo Challenge",
    slug: "echo-challenge",
    difficulty: "Easy",
    description:
      "Read the full input and print it back exactly after trimming trailing spaces and line breaks.",
    examples: [
      {
        input: "hello",
        output: "hello",
        explanation: "The program should return the input text."
      }
    ],
    testCases: [
      { name: "Public Case 1", input: "hello", expectedOutput: "hello", isHidden: false },
      { name: "Public Case 2", input: "neon code", expectedOutput: "neon code", isHidden: false },
      { name: "Hidden Case 1", input: "room sync", expectedOutput: "room sync", isHidden: true }
    ],
    starterCode: sharedStarterCode
  },
  {
    title: "Sum of Two Numbers",
    slug: "sum-of-two-numbers",
    difficulty: "Easy",
    description:
      "Read two space-separated integers and print their sum.",
    examples: [
      {
        input: "3 7",
        output: "10",
        explanation: "3 + 7 = 10."
      }
    ],
    testCases: [
      { name: "Public Case 1", input: "3 7", expectedOutput: "10", isHidden: false },
      { name: "Public Case 2", input: "10 15", expectedOutput: "25", isHidden: false },
      { name: "Hidden Case 1", input: "100 250", expectedOutput: "350", isHidden: true }
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trim().split(/\s+/).map(Number);
const [a, b] = input;
console.log((a || 0) + (b || 0));
`,
      python: `import sys
nums = list(map(int, sys.stdin.read().strip().split()))
a = nums[0] if len(nums) > 0 else 0
b = nums[1] if len(nums) > 1 else 0
print(a + b)
`,
      java: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    int a = sc.hasNextInt() ? sc.nextInt() : 0;
    int b = sc.hasNextInt() ? sc.nextInt() : 0;
    System.out.println(a + b);
  }
}
`,
      cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
  long long a = 0, b = 0;
  cin >> a >> b;
  cout << a + b;
  return 0;
}
`,
      c: `#include <stdio.h>

int main() {
  long long a = 0, b = 0;
  scanf("%lld %lld", &a, &b);
  printf("%lld", a + b);
  return 0;
}
`
    }
  },
  {
    title: "Reverse a String",
    slug: "reverse-a-string",
    difficulty: "Medium",
    description:
      "Read a single line of text and print the reversed string.",
    examples: [
      {
        input: "neon",
        output: "noen",
        explanation: "Reverse the input string character by character."
      }
    ],
    testCases: [
      { name: "Public Case 1", input: "neon", expectedOutput: "noen", isHidden: false },
      { name: "Public Case 2", input: "room", expectedOutput: "moor", isHidden: false },
      { name: "Hidden Case 1", input: "signal", expectedOutput: "langis", isHidden: true }
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const input = fs.readFileSync(0, "utf8").trimEnd();
console.log(input.split("").reverse().join(""));
`,
      python: `import sys
text = sys.stdin.read().rstrip("\n")
print(text[::-1])
`,
      java: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in).useDelimiter("\\A");
    String input = sc.hasNext() ? sc.next() : "";
    StringBuilder sb = new StringBuilder(input.stripTrailing());
    System.out.println(sb.reverse().toString());
  }
}
`,
      cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
  string input;
  getline(cin, input);
  reverse(input.begin(), input.end());
  cout << input;
  return 0;
}
`,
      c: `#include <stdio.h>
#include <string.h>

int main() {
  char s[4096];
  if (!fgets(s, sizeof(s), stdin)) return 0;
  size_t n = strlen(s);
  while (n > 0 && (s[n - 1] == '\n' || s[n - 1] == '\r')) s[--n] = '\0';
  for (int i = (int)n - 1; i >= 0; --i) putchar(s[i]);
  return 0;
}
`
    }
  }
];
