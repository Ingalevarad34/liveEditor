export const editorLanguages = [
  { key: "javascript", label: "JavaScript", monaco: "javascript" },
  { key: "python", label: "Python", monaco: "python" },
  { key: "java", label: "Java", monaco: "java" },
  { key: "cpp", label: "C++", monaco: "cpp" },
  { key: "c", label: "C", monaco: "c" }
];

export const starterCode = {
  javascript: `function solve(input) {\n  return input.trim();\n}\n\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8");\nconsole.log(solve(input));\n`,
  python: `def solve(text):\n    return text.strip()\n\nif __name__ == "__main__":\n    import sys\n    data = sys.stdin.read()\n    print(solve(data))\n`,
  java: `import java.util.*;\n\npublic class Main {\n  static String solve(String input) {\n    return input.trim();\n  }\n\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in).useDelimiter("\\\\A");\n    String input = sc.hasNext() ? sc.next() : "";\n    System.out.println(solve(input));\n  }\n}\n`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nstring solve(const string& input) {\n  string s = input;\n  while (!s.empty() && (s.back() == '\\n' || s.back() == '\\r' || s.back() == ' ')) s.pop_back();\n  return s;\n}\n\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  string input((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());\n  cout << solve(input);\n  return 0;\n}\n`,
  c: `#include <stdio.h>\n#include <string.h>\n\nint main() {\n  char input[4096];\n  size_t len = fread(input, 1, sizeof(input) - 1, stdin);\n  input[len] = '\\0';\n  while (len > 0 && (input[len-1] == '\\n' || input[len-1] == '\\r' || input[len-1] == ' ')) {\n    input[--len] = '\\0';\n  }\n  printf("%s", input);\n  return 0;\n}\n`
};
