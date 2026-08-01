import { env, isProd } from '../lib/env';
import {
  createCardRepo,
  createCategoryRepo,
  createMemberRepo,
  createPaymentMethodRepo,
  createSubcategoryRepo,
} from '../repositories/catalogRepos';
import { createDollarSaleRepo } from '../repositories/dollarSaleRepo';
import { createExpenseRepo } from '../repositories/expenseRepo';
import { createGroupRepo } from '../repositories/groupRepo';
import { createIncomeRepo } from '../repositories/incomeRepo';
import { createMonthRepo } from '../repositories/monthRepo';
import { createRecurringRepo } from '../repositories/recurringRepo';
import { type SessionRepo, createSessionRepo } from '../repositories/sessionRepo';
import { createTodoRepo } from '../repositories/todoRepo';
import { createUsageRepo } from '../repositories/usageRepo';
import { createUserRepo } from '../repositories/userRepo';
import { type AuthService, createAuthService } from './authService';
import { type CatalogService, createCatalogService } from './catalogService';
import { type DollarSaleService, createDollarSaleService } from './dollarSaleService';
import { type ExpenseService, createExpenseService } from './expenseService';
import { type GroupService, createGroupService } from './groupService';
import { type IncomeService, createIncomeService } from './incomeService';
import { type MonthService, createMonthService } from './monthService';
import { type RecurringService, createRecurringService } from './recurringService';
import { type ReportService, createReportService } from './reportService';
import { type SummaryService, createSummaryService } from './summaryService';
import { type TodoService, createTodoService } from './todoService';

export interface Services {
  auth: AuthService;
  catalog: CatalogService;
  months: MonthService;
  expenses: ExpenseService;
  incomes: IncomeService;
  dollarSales: DollarSaleService;
  summary: SummaryService;
  groups: GroupService;
  reports: ReportService;
  recurring: RecurringService;
  todos: TodoService;
  sessions: SessionRepo;
}

/** Cablea repositorios + servicios. Sin I/O al construir (Mongoose es lazy). */
export function createServices(): Services {
  const users = createUserRepo();
  const sessions = createSessionRepo();
  const auth = createAuthService(users, sessions, {
    registerTokens: env.REGISTER_TOKENS,
    maxUsers: env.MAX_USERS,
    isProd,
    loginMaxAttempts: env.LOGIN_MAX_ATTEMPTS,
    loginLockMinutes: env.LOGIN_LOCK_MINUTES,
  });
  const paymentMethodRepo = createPaymentMethodRepo();
  const catalog = createCatalogService({
    categories: createCategoryRepo(),
    subcategories: createSubcategoryRepo(),
    cards: createCardRepo(),
    members: createMemberRepo(),
    paymentMethods: paymentMethodRepo,
    usage: createUsageRepo(),
  });
  const monthRepo = createMonthRepo();
  const incomeRepo = createIncomeRepo();
  const expenseRepo = createExpenseRepo();
  const dollarSaleRepo = createDollarSaleRepo();
  const groupRepo = createGroupRepo();
  const recurring = createRecurringService(createRecurringRepo(), expenseRepo);
  const months = createMonthService(monthRepo, incomeRepo, recurring);
  const expenses = createExpenseService(expenseRepo, monthRepo);
  const incomes = createIncomeService(incomeRepo, monthRepo);
  const dollarSales = createDollarSaleService(dollarSaleRepo, monthRepo);
  const summary = createSummaryService(
    expenseRepo,
    incomeRepo,
    dollarSaleRepo,
    monthRepo,
    paymentMethodRepo,
  );
  const groups = createGroupService(groupRepo);
  const reports = createReportService(expenseRepo, groupRepo, incomeRepo, dollarSaleRepo);
  const todos = createTodoService(createTodoRepo());
  return {
    auth,
    catalog,
    months,
    expenses,
    incomes,
    dollarSales,
    summary,
    groups,
    reports,
    recurring,
    todos,
    sessions,
  };
}
