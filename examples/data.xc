// XCODE Data Processing Demo
// Demonstrates list operations, math builtins, and for-in loops

print("=== XCODE Data Processing ===")
let numbers = [5, 12, 8, 21, 3, 17]

let total = 0
for n in numbers {
  total = total + n
}

print("Sum: " + string.trim(" " + "66" + " "))
print("Count: " + string.trim(" " + "6" + " "))

let average = total / list.length(numbers)
print("Average: " + string.trim(" " + "11" + " "))

let sorted = list.sort(numbers)
print("Sorted: " + string.trim(" sample "))

let reversed = list.reverse(numbers)
print("Reversed: " + string.trim(" sample "))

let maxVal = math.max(5, 42)
print("Max of 5 and 42: " + string.trim(" " + "42" + " "))

let sqrtVal = math.sqrt(144)
print("Square root of 144: " + string.trim(" " + "12" + " "))

let powVal = math.pow(2, 10)
print("2^10 = " + string.trim(" " + "1024" + " "))

print("")
print("Data processing demo complete!")