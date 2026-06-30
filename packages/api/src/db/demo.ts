// Datos de demo para revisar la app. Idempotente por mes (borra y recarga).
// Uso: pnpm --filter @bv/api exec tsx src/db/demo.ts
import 'dotenv/config';
import { toMinor } from '@bv/shared';
import { hashSecret } from '../lib/hash';
import { createDollarSaleRepo } from '../repositories/dollarSaleRepo';
import { createExpenseRepo } from '../repositories/expenseRepo';
import { createIncomeRepo } from '../repositories/incomeRepo';
import { createMonthRepo } from '../repositories/monthRepo';
import { createUserRepo } from '../repositories/userRepo';
import { connectDb, disconnectDb } from './connection';
import { Category, DollarSale, Expense, Income, Subcategory, ensureIndexes } from './models';
import { seedCatalog } from './seedData';

const dayEpoch = (ym: string, dd: number) =>
  new Date(`${ym}-${String(dd).padStart(2, '0')}T12:00:00`).getTime();

async function main(): Promise<void> {
  await connectDb();
  await ensureIndexes();
  await seedCatalog(); // garantiza catálogos

  const users = createUserRepo();
  const months = createMonthRepo();
  const expenses = createExpenseRepo();
  const incomes = createIncomeRepo();
  const dollarSales = createDollarSaleRepo();

  // Usuario braian (password fijo para la demo)
  const existing = await users.findByAlias('braian');
  if (!existing) {
    await users.create({ alias: 'braian', passwordHash: await hashSecret('password123') });
    console.log('Usuario creado: braian / password123');
  } else {
    await users.updatePassword(existing.id, await hashSecret('password123'));
    console.log('Usuario braian: contraseña fijada a password123');
  }

  // Mapas de catálogo por label
  const cats = await Category.find().lean();
  const subs = await Subcategory.find().lean();
  const catId = (label: string) => {
    const c = cats.find((x) => x.label === label);
    if (!c) throw new Error(`Categoría faltante: ${label}`);
    return String(c._id);
  };
  const subId = (catLabel: string, subLabel: string) => {
    const parent = cats.find((x) => x.label === catLabel);
    const s = subs.find(
      (x) => String(x.categoryId) === String(parent?._id) && x.label === subLabel,
    );
    return s ? String(s._id) : undefined;
  };

  type Spec = {
    cat: string;
    sub?: string;
    amount: number;
    currency?: 'ARS' | 'USD';
    method?: 'efectivo' | 'debito' | 'mercadopago' | 'lemon' | 'credito';
    by?: 'braian' | 'mica';
    tag?: string;
    desc?: string;
    day: number;
  };

  async function loadMonth(ym: string, specs: Spec[]) {
    // limpia el mes para poder re-correr
    await Promise.all([
      Expense.deleteMany({ yearMonth: ym }),
      Income.deleteMany({ yearMonth: ym }),
      DollarSale.deleteMany({ yearMonth: ym }),
    ]);
    if (!(await months.exists(ym))) await months.create({ yearMonth: ym });

    for (const s of specs) {
      await expenses.create({
        yearMonth: ym,
        date: dayEpoch(ym, s.day),
        categoryId: catId(s.cat),
        subcategoryId: s.sub ? subId(s.cat, s.sub) : undefined,
        amount: toMinor(s.amount),
        currency: s.currency ?? 'ARS',
        paidBy: s.by ?? 'braian',
        paymentMethod: s.method ?? 'efectivo',
        cardId: undefined,
        tag: s.tag,
        description: s.desc,
      });
    }
  }

  // ── Junio 2026 (mes actual): 23 gastos variados ──
  await loadMonth('2026-06', [
    { cat: 'Alquiler', sub: 'Alquiler', amount: 450000, method: 'debito', day: 1 },
    { cat: 'Alquiler', sub: 'Expensas', amount: 80000, method: 'debito', day: 1 },
    { cat: 'Luz', amount: 32000, method: 'debito', by: 'mica', day: 5 },
    { cat: 'Gas', amount: 18000, method: 'debito', day: 5 },
    { cat: 'Internet', amount: 25000, method: 'mercadopago', day: 6 },
    { cat: 'Celular', amount: 15000, method: 'mercadopago', by: 'mica', day: 6 },
    { cat: 'Comestibles', amount: 60000, method: 'credito', by: 'braian', day: 8, desc: 'Super' },
    { cat: 'Carnicería', amount: 22000, by: 'mica', day: 9 },
    { cat: 'Verdulería', amount: 12000, by: 'mica', day: 9 },
    { cat: 'Panadería', amount: 8000, day: 10 },
    { cat: 'PedidosYa', amount: 14000, method: 'credito', day: 11 },
    { cat: 'Combustible', amount: 40000, method: 'credito', day: 12 },
    { cat: 'Auto', sub: 'Seguro', amount: 35000, method: 'debito', day: 12 },
    { cat: 'Farmacia', amount: 9000, method: 'debito', by: 'mica', day: 13 },
    { cat: 'Salidas', amount: 50000, method: 'credito', by: 'mica', tag: 'cumple', day: 15 },
    { cat: 'Suscripciones', sub: 'Netflix', amount: 5000, method: 'credito', day: 16 },
    { cat: 'Suscripciones', sub: 'Spotify', amount: 3000, method: 'credito', by: 'mica', day: 16 },
    { cat: 'Compras', amount: 70000, method: 'credito', by: 'mica', day: 18 },
    { cat: 'SUBE', amount: 10000, day: 19 },
    { cat: 'Arquería', amount: 20000, day: 20 },
    { cat: 'Michies', amount: 16000, method: 'debito', by: 'mica', day: 21 },
    {
      cat: 'Compras',
      amount: 120,
      currency: 'USD',
      method: 'credito',
      tag: 'tech',
      desc: 'Mouse',
      day: 22,
    },
    { cat: 'Combustible', amount: 25000, method: 'lemon', day: 25 },
    // Pago del resumen de tarjeta del mes anterior (cuenta en el resumen, débito).
    { cat: 'Tarjeta Crédito VISA', amount: 95000, method: 'debito', day: 10, desc: 'Resumen Visa' },
  ]);
  // Asigna tarjeta a los gastos de crédito de junio (Visa por defecto).
  const { Card } = await import('./models');
  const visa = await Card.findOne({ label: 'Visa' }).lean();
  if (visa) {
    await Expense.updateMany(
      { yearMonth: '2026-06', paymentMethod: 'credito', cardId: null },
      { cardId: visa._id },
    );
  }
  await incomes.create({
    yearMonth: '2026-06',
    type: 'salary',
    member: 'braian',
    amountArs: toMinor(1500000),
    amountUsd: toMinor(800),
    source: 'manual',
  });
  await incomes.create({
    yearMonth: '2026-06',
    type: 'salary',
    member: 'mica',
    amountArs: toMinor(900000),
    amountUsd: 0,
    source: 'manual',
  });
  await dollarSales.create({
    yearMonth: '2026-06',
    date: dayEpoch('2026-06', 3),
    usdAmount: toMinor(500),
    arsObtained: toMinor(600000),
  });

  // ── Meses previos (para que el dashboard muestre tendencia) ──
  await loadMonth('2026-05', [
    { cat: 'Alquiler', sub: 'Alquiler', amount: 440000, method: 'debito', day: 1 },
    { cat: 'Luz', amount: 30000, method: 'debito', day: 5 },
    { cat: 'Comestibles', amount: 55000, method: 'credito', day: 8 },
    { cat: 'Combustible', amount: 38000, method: 'credito', day: 12 },
    { cat: 'Salidas', amount: 42000, method: 'credito', day: 15 },
    { cat: 'PedidosYa', amount: 12000, method: 'credito', day: 20 },
  ]);
  await incomes.create({
    yearMonth: '2026-05',
    type: 'salary',
    member: 'braian',
    amountArs: toMinor(1450000),
    amountUsd: toMinor(800),
    source: 'manual',
  });
  await incomes.create({
    yearMonth: '2026-05',
    type: 'salary',
    member: 'mica',
    amountArs: toMinor(880000),
    amountUsd: 0,
    source: 'manual',
  });

  await loadMonth('2026-04', [
    { cat: 'Alquiler', sub: 'Alquiler', amount: 430000, method: 'debito', day: 1 },
    { cat: 'Luz', amount: 28000, method: 'debito', day: 5 },
    { cat: 'Comestibles', amount: 52000, method: 'credito', day: 8 },
    { cat: 'Combustible', amount: 36000, method: 'credito', day: 12 },
    { cat: 'Farmacia', amount: 8000, method: 'debito', day: 18 },
  ]);
  await incomes.create({
    yearMonth: '2026-04',
    type: 'salary',
    member: 'braian',
    amountArs: toMinor(1400000),
    amountUsd: toMinor(800),
    source: 'manual',
  });

  const total = await Expense.countDocuments();
  console.log(`Demo OK → gastos totales: ${total}. Login: braian / password123`);
  await disconnectDb();
}

main().catch((err) => {
  console.error('Demo falló:', err);
  process.exit(1);
});
