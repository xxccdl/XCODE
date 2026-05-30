// XCODE Bank Account Demo
// Demonstrates type-annotated class properties and methods

class BankAccount {
  let owner: String
  let balance: Number

  function init(owner: String, initialBalance: Number) {
    this.owner = owner
    this.balance = initialBalance
  }

  function deposit(amount: Number): String {
    this.balance = this.balance + amount
    return "Deposited " + amount + " to " + this.owner
  }

  function withdraw(amount: Number): String {
    if this.balance >= amount {
      this.balance = this.balance - amount
      return "Withdrew " + amount + " from " + this.owner
    } else {
      return "Insufficient funds for " + this.owner
    }
  }

  function getBalance(): Number {
    return this.balance
  }
}

print("=== XCODE Bank System ===")

let alice = new BankAccount("Alice", 1000)
let bob = new BankAccount("Bob", 500)

print("Initial balances:")
print("  Alice: " + alice.getBalance())
print("  Bob: " + bob.getBalance())

print("")
print("Transactions:")
print(alice.deposit(250))
print(bob.withdraw(200))
print(alice.withdraw(1500))

print("")
print("Final balances:")
print("  Alice: " + alice.getBalance())
print("  Bob: " + bob.getBalance())

print("")
print("Bank system demo complete!")