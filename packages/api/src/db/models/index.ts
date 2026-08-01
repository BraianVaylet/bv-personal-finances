import { Card } from './Card';
import { Category } from './Category';
import { DollarSale } from './DollarSale';
import { Expense } from './Expense';
import { Group } from './Group';
import { Income } from './Income';
import { Member } from './Member';
import { Month } from './Month';
import { PaymentMethod } from './PaymentMethod';
import { RecurringExpense } from './RecurringExpense';
import { Session } from './Session';
import { Subcategory } from './Subcategory';
import { Todo } from './Todo';
import { User } from './User';

export {
  User,
  Session,
  Category,
  Subcategory,
  Card,
  Member,
  Month,
  Income,
  Expense,
  DollarSale,
  Group,
  RecurringExpense,
  PaymentMethod,
  Todo,
};

/** Sincroniza índices (unique, TTL de sesiones, etc.). Llamar tras conectar. */
export async function ensureIndexes(): Promise<void> {
  await Promise.all([
    User.init(),
    Session.init(),
    Category.init(),
    Subcategory.init(),
    Card.init(),
    Member.init(),
    Month.init(),
    Income.init(),
    Expense.init(),
    DollarSale.init(),
    Group.init(),
    RecurringExpense.init(),
    PaymentMethod.init(),
    Todo.init(),
  ]);
}
