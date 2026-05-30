import { Program, Statement, Expression, InfixExpression, IfStatement, WhileStatement } from '../parser/ast';

export class Optimizer {
  private changes = 0;

  optimize(program: Program): Program {
    this.changes = 0;
    const body = program.body
      .map(s => this.optimizeStatement(s))
      .filter((s): s is Statement => s !== null);
    return { kind: 'Program', body };
  }

  getChanges(): number {
    return this.changes;
  }

  private optimizeStatement(stmt: Statement): Statement | null {
    switch (stmt.kind) {
      case 'LetStatement': {
        stmt.value = this.optimizeExpression(stmt.value);
        return stmt;
      }
      case 'ExpressionStatement': {
        stmt.expression = this.optimizeExpression(stmt.expression);
        return stmt;
      }
      case 'IfStatement': {
        const condition = this.optimizeExpression(stmt.condition);
        // Constant folding: if condition is always true, remove if wrapper
        if (condition.kind === 'BooleanLiteral') {
          this.changes++;
          if (condition.value) {
            const body = stmt.consequence
              .map(s => this.optimizeStatement(s))
              .filter((s): s is Statement => s !== null);
            return { kind: 'BlockStatement', body };
          } else if (stmt.alternative) {
            const body = stmt.alternative
              .map(s => this.optimizeStatement(s))
              .filter((s): s is Statement => s !== null);
            return { kind: 'BlockStatement', body };
          }
          return null; // dead code removal
        }
        stmt.condition = condition;
        stmt.consequence = stmt.consequence
          .map(s => this.optimizeStatement(s))
          .filter((s): s is Statement => s !== null);
        if (stmt.alternative) {
          stmt.alternative = stmt.alternative
            .map(s => this.optimizeStatement(s))
            .filter((s): s is Statement => s !== null);
        }
        return stmt;
      }
      case 'WhileStatement': {
        const condition = this.optimizeExpression(stmt.condition);
        if (condition.kind === 'BooleanLiteral' && !condition.value) {
          this.changes++;
          return null; // dead code: while(false) removed
        }
        stmt.condition = condition;
        stmt.body = stmt.body
          .map(s => this.optimizeStatement(s))
          .filter((s): s is Statement => s !== null);
        return stmt;
      }
      case 'FunctionDeclaration': {
        stmt.body = stmt.body
          .map(s => this.optimizeStatement(s))
          .filter((s): s is Statement => s !== null);
        return stmt;
      }
      case 'ReturnStatement': {
        if (stmt.value) {
          stmt.value = this.optimizeExpression(stmt.value);
        }
        return stmt;
      }
      default:
        return stmt;
    }
  }

  private optimizeExpression(expr: Expression): Expression {
    switch (expr.kind) {
      case 'InfixExpression': {
        const left = this.optimizeExpression(expr.left);
        const right = this.optimizeExpression(expr.right);

        // Constant folding for numeric expressions
        if (left.kind === 'NumberLiteral' && right.kind === 'NumberLiteral') {
          this.changes++;
          const lv = left.value;
          const rv = right.value;
          switch (expr.operator) {
            case '+': return { kind: 'NumberLiteral', value: lv + rv };
            case '-': return { kind: 'NumberLiteral', value: lv - rv };
            case '*': return { kind: 'NumberLiteral', value: lv * rv };
            case '/': return { kind: 'NumberLiteral', value: lv / rv };
            case '%': return { kind: 'NumberLiteral', value: lv % rv };
            case '>': return { kind: 'BooleanLiteral', value: lv > rv };
            case '<': return { kind: 'BooleanLiteral', value: lv < rv };
            case '>=': return { kind: 'BooleanLiteral', value: lv >= rv };
            case '<=': return { kind: 'BooleanLiteral', value: lv <= rv };
            case '==': return { kind: 'BooleanLiteral', value: lv === rv };
            case '!=': return { kind: 'BooleanLiteral', value: lv !== rv };
          }
        }

        // String concatenation folding
        if (left.kind === 'StringLiteral' && right.kind === 'StringLiteral' && expr.operator === '+') {
          this.changes++;
          return { kind: 'StringLiteral', value: left.value + right.value };
        }

        // Boolean logic folding
        if (left.kind === 'BooleanLiteral' && right.kind === 'BooleanLiteral') {
          this.changes++;
          if (expr.operator === '&&') return { kind: 'BooleanLiteral', value: left.value && right.value };
          if (expr.operator === '||') return { kind: 'BooleanLiteral', value: left.value || right.value };
        }

        // AND short-circuit: true && x => x
        if (expr.operator === '&&' && left.kind === 'BooleanLiteral' && left.value) {
          this.changes++;
          return right;
        }
        // AND short-circuit: false && x => false
        if (expr.operator === '&&' && left.kind === 'BooleanLiteral' && !left.value) {
          this.changes++;
          return { kind: 'BooleanLiteral', value: false };
        }
        // OR short-circuit: true || x => true
        if (expr.operator === '||' && left.kind === 'BooleanLiteral' && left.value) {
          this.changes++;
          return { kind: 'BooleanLiteral', value: true };
        }
        // OR short-circuit: false || x => x
        if (expr.operator === '||' && left.kind === 'BooleanLiteral' && !left.value) {
          this.changes++;
          return right;
        }

        expr.left = left;
        expr.right = right;
        return expr;
      }
      case 'PrefixExpression': {
        expr.right = this.optimizeExpression(expr.right);
        // Constant folding for prefix
        if (expr.right.kind === 'NumberLiteral' && expr.operator === '-') {
          this.changes++;
          return { kind: 'NumberLiteral', value: -expr.right.value };
        }
        if (expr.right.kind === 'BooleanLiteral' && expr.operator === '!') {
          this.changes++;
          return { kind: 'BooleanLiteral', value: !expr.right.value };
        }
        return expr;
      }
      case 'CallExpression': {
        expr.args = expr.args.map(a => this.optimizeExpression(a));
        return expr;
      }
      case 'ListLiteral': {
        expr.elements = expr.elements.map(e => this.optimizeExpression(e));
        return expr;
      }
      case 'AssignmentExpression': {
        expr.value = this.optimizeExpression(expr.value);
        return expr;
      }
      default:
        return expr;
    }
  }
}
