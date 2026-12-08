
import { useEffect, useState } from 'react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import './App.css';
import Auth from './Auth';

import {
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction as deleteTransactionAPI,
  getToken,
  clearTokens,
} from './api';

const categories = [
  'Food',
  'Transport',
  'Education',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Salary',
  'Other',
];

const chartColors = [
  '#8b5cf6',
  '#06b6d4',
  '#f59e0b',
  '#ec4899',
  '#10b981',
  '#6366f1',
  '#f97316',
  '#14b8a6',
  '#a855f7',
];

const emptyForm = {
  title: '',
  amount: '',
  transaction_type: 'expense',
  category: '',
  date: new Date().toISOString().split('T')[0],
  description: '',
};

function App() {
  // Authentication
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(getToken())
  );

  const [currentUsername, setCurrentUsername] = useState(
    localStorage.getItem('username') || ''
  );

  // Transaction states
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  // Load transactions from Django API
  async function loadTransactions() {
    try {
      const data = await getTransactions();

      setTransactions(data);
      setError('');
    } catch (err) {
      setError(
        err.message || 'Unable to load transactions. Check the backend server.'
      );

      if (!getToken()) {
        setIsAuthenticated(false);
        setTransactions([]);
      }
    } finally {
      setLoading(false);
    }
  }

  // Load transactions only after login
  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      loadTransactions();
    } else {
      setTransactions([]);
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Login
  function handleLogin(username) {
    localStorage.setItem('username', username);
    setCurrentUsername(username);
    setIsAuthenticated(true);
  }

  // Logout
  function handleLogout() {
    clearTokens();
    localStorage.removeItem('username');

    setCurrentUsername('');
    setTransactions([]);
    setError('');
    setIsAuthenticated(false);
    closeForm();
  }

  // Financial calculations
  const totalIncome = transactions
    .filter(item => item.transaction_type === 'income')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalExpenses = transactions
    .filter(item => item.transaction_type === 'expense')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalBalance = totalIncome - totalExpenses;

  // Current month
  const currentMonth = new Date().toISOString().slice(0, 7);

  const monthlyTransactions = transactions.filter(
    item => item.date.startsWith(currentMonth)
  );

  const monthlyIncome = monthlyTransactions
    .filter(item => item.transaction_type === 'income')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const monthlyExpenses = monthlyTransactions
    .filter(item => item.transaction_type === 'expense')
    .reduce((sum, item) => sum + Number(item.amount), 0);

  // Category totals
  const categoryTotals = categories
    .map(category => ({
      name: category,
      amount: monthlyTransactions
        .filter(
          item =>
            item.transaction_type === 'expense' &&
            item.category === category
        )
        .reduce((sum, item) => sum + Number(item.amount), 0),
    }))
    .filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  // Last six months chart data
  const monthlyChartData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));

    const monthKey = date.toISOString().slice(0, 7);

    const monthTransactions = transactions.filter(
      item => item.date.startsWith(monthKey)
    );

    return {
      month: date.toLocaleString('en-US', {
        month: 'short',
      }),

      Income: monthTransactions
        .filter(item => item.transaction_type === 'income')
        .reduce((sum, item) => sum + Number(item.amount), 0),

      Expenses: monthTransactions
        .filter(item => item.transaction_type === 'expense')
        .reduce((sum, item) => sum + Number(item.amount), 0),
    };
  });

  // Search and filter transactions
  const filteredTransactions = [...transactions]
    .filter(transaction =>
      transaction.title
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    )
    .filter(
      transaction =>
        typeFilter === 'all' ||
        transaction.transaction_type === typeFilter
    )
    .filter(
      transaction =>
        categoryFilter === 'all' ||
        transaction.category === categoryFilter
    )
    .sort((a, b) => {
      if (sortOrder === 'newest') {
        return new Date(b.date) - new Date(a.date);
      }

      return new Date(a.date) - new Date(b.date);
    });

  // Handle form input changes
  function handleChange(event) {
    const { name, value } = event.target;

    setFormData(previous => ({
      ...previous,
      [name]: value,
    }));
  }

  // Open edit form
  function startEdit(transaction) {
    setEditingId(transaction.id);

    setFormData({
      title: transaction.title,
      amount: transaction.amount,
      transaction_type: transaction.transaction_type,
      category: transaction.category,
      date: transaction.date,
      description: transaction.description || '',
    });

    setShowForm(true);
  }

  // Close and reset form
  function closeForm() {
    setShowForm(false);
    setEditingId(null);

    setFormData({
      ...emptyForm,
      date: new Date().toISOString().split('T')[0],
    });
  }

  // Add or update transaction
  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError('');

    try {
      const transactionData = {
        ...formData,
        amount: Number(formData.amount),
      };

      if (editingId) {
        await updateTransaction(editingId, transactionData);
      } else {
        await addTransaction(transactionData);
      }

      closeForm();
      await loadTransactions();

    } catch (err) {
      setError(
        err.message || 'Unable to save transaction. Please check your details.'
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete transaction
  async function deleteTransaction(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?'
    );

    if (!confirmed) return;

    try {
      setError('');

      await deleteTransactionAPI(id);
      await loadTransactions();

    } catch (err) {
      setError(err.message || 'Unable to delete transaction.');
    }
  }

  // Reset filters
  function resetFilters() {
    setSearchTerm('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setSortOrder('newest');
  }

  // Show login/register page when logged out
  if (!isAuthenticated) {
    return <Auth onLogin={handleLogin} />;
  }

  // Dashboard
  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">

        <h2 className="logo">
          PennyWise<span>.</span>
        </h2>

        <p className="menu-title">MENU</p>

        <nav>
          <a className="active" href="#dashboard">
            ▦ Dashboard
          </a>

          <a href="#transactions">
            ↔ Transactions
          </a>

          <a href="#reports">
            ▤ Reports
          </a>
        </nav>

        <div className="sidebar-bottom">
          <a href="#settings">⚙ Settings</a>
          <a href="#help">? Help Center</a>
        </div>

      </aside>

      {/* Main Dashboard */}
      <main className="main-content" id="dashboard">

        {/* Header */}
        <header className="topbar">

          <div>
            <h1>Dashboard</h1>
            <p>Welcome back! Here's your financial overview.</p>
          </div>

          <div className="profile">

            <div className="avatar">
              {currentUsername.charAt(0).toUpperCase() || 'U'}
            </div>

            <div>
              <strong>{currentUsername || 'User'}</strong>
              <small>Personal Account</small>
            </div>

            <button type="button" onClick={handleLogout}>
              Logout
            </button>

          </div>

        </header>

        {/* Error message */}
        {error && (
          <p className="negative">{error}</p>
        )}

        {/* Financial Summary */}
        <section className="summary-grid">

          <div className="summary-card balance-card">
            <p>Total Balance</p>

            <h2>
              Rs. {totalBalance.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </h2>

            <span>Available balance</span>
          </div>

          <div className="summary-card">
            <p>Total Income</p>

            <h2>
              Rs. {totalIncome.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </h2>

            <span className="positive">↑ Total income</span>
          </div>

          <div className="summary-card">
            <p>Total Expenses</p>

            <h2>
              Rs. {totalExpenses.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </h2>

            <span className="negative">↓ Total expenses</span>
          </div>

        </section>

        {/* Monthly Summary */}
        <section className="summary-grid reports-grid" id="reports">

          <div className="summary-card">
            <p>Monthly Income</p>

            <h2>
              Rs. {monthlyIncome.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </h2>

            <span className="positive">Current month</span>
          </div>

          <div className="summary-card">
            <p>Monthly Expenses</p>

            <h2>
              Rs. {monthlyExpenses.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </h2>

            <span className="negative">Current month</span>
          </div>

        </section>

        {/* Income vs Expenses Chart */}
        <section className="panel chart-panel">

          <div className="panel-heading">
            <div>
              <h3>Income vs Expenses</h3>
              <p>Financial overview of the last six months</p>
            </div>
          </div>

          <div className="chart-container">

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyChartData}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis dataKey="month" />

                <YAxis />

                <Tooltip
                  formatter={value =>
                    `Rs. ${Number(value).toLocaleString('en-US')}`
                  }
                />

                <Legend />

                <Bar
                  dataKey="Income"
                  fill="#8b5cf6"
                  radius={[6, 6, 0, 0]}
                />

                <Bar
                  dataKey="Expenses"
                  fill="#06b6d4"
                  radius={[6, 6, 0, 0]}
                />

              </BarChart>
            </ResponsiveContainer>

          </div>

        </section>

        {/* Expense Breakdown Chart */}
        <section className="panel chart-panel">

          <div className="panel-heading">
            <div>
              <h3>Expense Breakdown</h3>
              <p>Monthly spending by category</p>
            </div>
          </div>

          {categoryTotals.length === 0 ? (
            <p>No expenses recorded this month.</p>
          ) : (

            <div className="chart-container">

              <ResponsiveContainer width="100%" height={300}>
                <PieChart>

                  <Pie
                    data={categoryTotals}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={105}
                    paddingAngle={3}
                    label
                  >

                    {categoryTotals.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}

                  </Pie>

                  <Tooltip
                    formatter={value =>
                      `Rs. ${Number(value).toLocaleString('en-US')}`
                    }
                  />

                  <Legend />

                </PieChart>
              </ResponsiveContainer>

            </div>
          )}

        </section>

        {/* Expense Category Report */}
        <section className="panel category-report">

          <div className="panel-heading">
            <div>
              <h3>Expense Categories</h3>
              <p>Monthly spending by category</p>
            </div>
          </div>

          {categoryTotals.length === 0 ? (
            <p>No expenses recorded this month.</p>
          ) : (

            categoryTotals.map(item => (
              <div className="category-report-row" key={item.name}>

                <div>
                  <strong>{item.name}</strong>

                  <span>
                    Rs. {item.amount.toLocaleString('en-US')}
                  </span>
                </div>

                <div className="category-progress">
                  <div
                    style={{
                      width: `${(item.amount / monthlyExpenses) * 100}%`,
                    }}
                  />
                </div>

              </div>
            ))

          )}

        </section>

        {/* Transactions */}
        <section className="panel transactions" id="transactions">

          <div className="panel-heading">

            <div>
              <h3>Recent Transactions</h3>
              <p>Your financial activities</p>
            </div>

            <button
              type="button"
              onClick={() =>
                showForm ? closeForm() : setShowForm(true)
              }
            >
              {showForm ? 'Close Form' : '+ Add Transaction'}
            </button>

          </div>

          {/* Transaction Form */}
          {showForm && (

            <form
              className="transaction-form"
              onSubmit={handleSubmit}
            >

              <h3>
                {editingId ? 'Edit Transaction' : 'New Transaction'}
              </h3>

              <label>Transaction Type</label>

              <select
                name="transaction_type"
                value={formData.transaction_type}
                onChange={handleChange}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>

              <label>Title</label>

              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Grocery Shopping"
                required
              />

              <label>Amount (Rs.)</label>

              <input
                name="amount"
                type="number"
                min="0.01"
                step="0.01"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                required
              />

              <label>Category</label>

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="">Select Category</option>

                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}

              </select>

              <label>Date</label>

              <input
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
              />

              <label>Description (Optional)</label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Add a note..."
              />

              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Transaction'
                    : 'Save Transaction'}
              </button>

            </form>

          )}

          {/* Search and Filters */}
          <div className="filter-section">

            <h3>Search & Filter</h3>

            <div className="filter-grid">

              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={event => setSearchTerm(event.target.value)}
              />

              <select
                value={typeFilter}
                onChange={event => setTypeFilter(event.target.value)}
              >
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>

              <select
                value={categoryFilter}
                onChange={event => setCategoryFilter(event.target.value)}
              >
                <option value="all">All Categories</option>

                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}

              </select>

              <select
                value={sortOrder}
                onChange={event => setSortOrder(event.target.value)}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>

              <button
                type="button"
                className="reset-filter-button"
                onClick={resetFilters}
              >
                Reset Filters
              </button>

            </div>

          </div>

          {/* Transaction List */}
          <div className="transaction-results">

            <p className="results-count">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </p>

            {loading && (
              <p>Loading transactions...</p>
            )}

            {!loading && filteredTransactions.length === 0 && (
              <p>No matching transactions found.</p>
            )}

            {!loading && filteredTransactions.map(transaction => (

              <div className="transaction-row" key={transaction.id}>

                <div className="transaction-info">

                  <div>
                    <span>
                      {transaction.transaction_type === 'income'
                        ? '💰'
                        : '💳'}
                    </span>

                    <strong>{transaction.title}</strong>

                    <small>
                      {' '}— {transaction.category} | {transaction.date}
                    </small>
                  </div>

                  <div className="transaction-actions">

                    <button
                      type="button"
                      onClick={() => startEdit(transaction)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteTransaction(transaction.id)}
                    >
                      Delete
                    </button>

                  </div>

                </div>

                <strong
                  className={
                    transaction.transaction_type === 'income'
                      ? 'positive'
                      : 'negative'
                  }
                >
                  {transaction.transaction_type === 'income' ? '+' : '-'}

                  {' '}Rs. {Number(transaction.amount).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                  })}

                </strong>

              </div>

            ))}

          </div>

        </section>

      </main>

    </div>
  );
}

export default App;
