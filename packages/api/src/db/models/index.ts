import { Card } from './Card';
import { Category } from './Category';
import { Expense } from './Expense';
import { Income } from './Income';
import { Member } from './Member';
import { Month } from './Month';
import { Session } from './Session';
import { Subcategory } from './Subcategory';
import { User } from './User';

export { User, Session, Category, Subcategory, Card, Member, Month, Income, Expense };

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
  ]);
}
