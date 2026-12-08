
import { useState } from 'react';
import { loginUser, registerUser } from './api';
import './Auth.css';

function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (mode === 'register') {
        await registerUser({
          username,
          email,
          password,
        });

        setSuccess('Account created successfully! Please login.');
        setMode('login');
        setPassword('');
      } else {
        await loginUser(username, password);
        onLogin(username);
      }
    } catch (err) {
      setError(
        err.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="auth-brand">
          <h1>PennyWise<span>.</span></h1>
          <p>Manage your money. Build better habits.</p>
        </div>

        <div className="auth-heading">
          <h2>
            {mode === 'login' ? 'Welcome Back!' : 'Create Account'}
          </h2>

          <p>
            {mode === 'login'
              ? 'Login to access your personal dashboard.'
              : 'Create your PennyWise account to get started.'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>

          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={event => setUsername(event.target.value)}
            placeholder="Enter your username"
            required
          />

          {mode === 'register' && (
            <>
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="Enter your email"
                required
              />
            </>
          )}

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Enter your password"
            minLength={8}
            required
          />

          {error && <p className="auth-error">{error}</p>}
          {success && <p className="auth-success">{success}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login'
                : 'Create Account'}
          </button>

        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <p>
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
              >
                Register
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
              >
                Login
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

export default Auth;
