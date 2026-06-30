// Cuenta referencias en colecciones transaccionales (expenses/incomes) para decidir
// si un elemento de catálogo se puede borrar. Usa colecciones crudas porque esos
// modelos llegan en fases posteriores (4/5); la consulta funciona igual.
import mongoose from 'mongoose';

function oid(id: string): mongoose.Types.ObjectId {
  return new mongoose.Types.ObjectId(id);
}

export function createUsageRepo() {
  const expenses = () => mongoose.connection.collection('expenses');
  const incomes = () => mongoose.connection.collection('incomes');

  return {
    expensesByCategory: (id: string) => expenses().countDocuments({ categoryId: oid(id) }),
    expensesBySubcategory: (id: string) => expenses().countDocuments({ subcategoryId: oid(id) }),
    expensesByCard: (id: string) => expenses().countDocuments({ cardId: oid(id) }),
    expensesByMember: (key: string) => expenses().countDocuments({ paidBy: key }),
    expensesByMethod: (key: string) => expenses().countDocuments({ paymentMethod: key }),
    incomesByMember: (key: string) => incomes().countDocuments({ member: key }),
  };
}

export type UsageRepo = ReturnType<typeof createUsageRepo>;
