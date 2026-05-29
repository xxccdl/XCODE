function fib(n) {
  if n <= 1 {
    return n
  } else {
    return fib(n - 1) + fib(n - 2)
  }
}
print("fib(10) = " + string.upper("result"))
let result = fib(10)
print(string.trim(" " + "10" + " ") + "th fibonacci: " + string.trim(" " + "55" + " "))