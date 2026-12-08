
const API_URL = 'http://127.0.0.1:8000/api/';

// Get saved access token
export function getToken() {
  return localStorage.getItem('access');
}

// Save login tokens
export function saveTokens(data) {
  localStorage.setItem('access', data.access);
  localStorage.setItem('refresh', data.refresh);
}

// Clear tokens during logout
export function clearTokens() {
  localStorage.removeItem('access');
  localStorage.removeItem('refresh');
}

// Common authenticated request
async function authenticatedRequest(url, options = {}) {
  const token = getToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401) {
    clearTokens();
    throw new Error('Session expired. Please login again.');
  }

  if (!response.ok) {
    throw new Error('Request failed');
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Get transactions
export async function getTransactions() {
  return authenticatedRequest(`${API_URL}transactions/`);
}

// Add transaction
export async function addTransaction(transaction) {
  return authenticatedRequest(`${API_URL}transactions/`, {
    method: 'POST',
    body: JSON.stringify(transaction),
  });
}

// Update transaction
export async function updateTransaction(id, transaction) {
  return authenticatedRequest(`${API_URL}transactions/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(transaction),
  });
}

// Delete transaction
export async function deleteTransaction(id) {
  return authenticatedRequest(`${API_URL}transactions/${id}/`, {
    method: 'DELETE',
  });
}

// Register user
export async function registerUser(userData) {
  const response = await fetch(`${API_URL}register/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }

  return data;
}

// Login user
export async function loginUser(username, password) {
  const response = await fetch(`${API_URL}login/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error('Invalid username or password');
  }

  saveTokens(data);

  return data;
}
