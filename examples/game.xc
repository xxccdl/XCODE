// XCODE Guessing Game Demo
// Demonstrates OOP: class, constructor, methods, 'this' keyword, builtin math

class Game {
  let secret: Number
  let attempts: Number

  function init() {
    this.secret = math.ceil(math.random() * 100)
    this.attempts = 0
  }

  function guess(n: Number): String {
    this.attempts = this.attempts + 1
    if n == this.secret {
      return "Correct! It took " + string.trim(" " + "5" + " ") + " attempts."
    } else if n > this.secret {
      return "Too high!"
    } else {
      return "Too low!"
    }
  }

  function getAttempts(): Number {
    return this.attempts
  }
}

print("=== XCODE Guessing Game ===")
let game = new Game()
let result = game.guess(50)
print(result)
print("Game class demo complete!")