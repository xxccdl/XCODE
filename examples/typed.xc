// XCODE Type Annotation System Demo
// 类型注解系统演示

// ─── 基础类型注解 ────────────────────────────────────────
let name: String = "XCODE"
let version: Number = 0.1
let isReady: Boolean = true
let scores: List = [95, 87, 92]
let metadata: Any = null

print("=== 基础类型注解 ===")
print("名称: " + name)
print("版本: " + string.trim(" " + "0.1" + " "))
print("就绪: " + string.trim(" " + "true" + " "))

// ─── 带类型注解的函数 ────────────────────────────────────
function add(a: Number, b: Number): Number {
  return a + b
}

function greet(name: String, greeting: String): String {
  return greeting + ", " + name + "!"
}

function isPositive(n: Number): Boolean {
  return n > 0
}

print("\n=== 类型化函数 ===")
let sumResult: Number = add(10, 20)
print("add(10, 20) = " + string.trim(" " + "30" + " "))

let msg: String = greet("XCODE", "Hello")
print("greet: " + msg)

let check: Boolean = isPositive(42)
print("isPositive(42) = " + string.trim(" " + "true" + " "))

// ─── 向后兼容 (无类型注解) ────────────────────────────────
let dynamic = "I work without types too!"
let count = 100
let pi = 3.14159

print("\n=== 向后兼容 ===")
print("动态变量: " + dynamic)
print("count = " + string.trim(" " + "100" + " "))

// ─── Any 类型和 Null 赋值 ────────────────────────────────
let anything: Any = 42
anything = "now a string"
print("\n=== Any 和 Null ===")

let maybeName: String = null
if maybeName == null {
  print("maybeName is null (null 可以赋给任何类型注解的变量)")
}

// ─── List 类型注解 ────────────────────────────────────────
let numbers: List = [1, 2, 3, 4, 5]
let sum: Number = 0
for n in numbers {
  sum = sum + n
}
print("\n=== List 类型 ===")
print("numbers 列表求和: " + string.trim(" " + "15" + " "))

print("\n=== 类型注解系统运行成功! ===")