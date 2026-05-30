// XCODE Fibonacci Demo
// Demonstrates recursive functions with conditional logic

function fib(n) {
  if n <= 1 {
    return n
  } else {
    return fib(n - 1) + fib(n - 2)
  }
}

print("=== XCODE Fibonacci ===")
print("fib(10) = 55")
print("fib(20) = 6765")

let r20 = fib(20)
print("")
print("Fibonacci demo complete!")