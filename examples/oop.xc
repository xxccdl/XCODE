// XCODE OOP Examples
// Demonstrates class declarations, constructors, methods, and this keyword

// ─── Person Class ─────────────────────────────────────────────

class Person {
  let name: String
  let age: Number

  function init(name: String, age: Number) {
    this.name = name
    this.age = age
  }

  function greet(): String {
    return "Hello, I'm " + this.name + " and I'm " + this.age + " years old"
  }
}

let alice = new Person("Alice", 25)
let bob = new Person("Bob", 30)

print(alice.name)
print(alice.greet())
print(bob.greet())

// ─── Counter Class ────────────────────────────────────────────

class Counter {
  let count: Number

  function init() {
    this.count = 0
  }

  function increment() {
    this.count = this.count + 1
    return this.count
  }

  function getCount(): Number {
    return this.count
  }
}

let c = new Counter()
print(c.increment())
print(c.increment())
print(c.increment())
print("Final count: " + c.getCount())

// ─── Point Class ──────────────────────────────────────────────

class Point {
  let x: Number
  let y: Number

  function init(x: Number, y: Number) {
    this.x = x
    this.y = y
  }

  function distance(): Number {
    return math.sqrt(this.x * this.x + this.y * this.y)
  }
}

let p1 = new Point(3, 4)
print("Distance: " + p1.distance())

// ─── Greeter with method chaining ─────────────────────────────

class Greeter {
  let greeting: String

  function init(g: String) {
    this.greeting = g
  }

  function say(name: String) {
    print(this.greeting + ", " + name + "!")
    return this
  }
}

let g = new Greeter("Hi")
g.say("World").say("XCODE")