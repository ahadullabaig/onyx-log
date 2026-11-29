import React, { useState } from 'react';

// The access-code screen. Uses raw fetch (not apiFetch): there is no token yet,
// and a 401 here means a wrong code, not an expired session.
function Login({ onLoginSuccess }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password) return;

    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(res.status === 401 ? 'That code is not right. Try again.' : data.error || 'Could not sign in. Try again.');
      }
      onLoginSuccess(data.token);
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach the server. Check that it is running.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login">
      <span className="login-ghost" aria-hidden="true">250</span>
      <div className="login-head">
        <h1 className="login-mark">ONYX</h1>
        <p className="login-tag">The log for one Duke 250. Fuel, service and what is due next.</p>
      </div>
      <div className="login-band" aria-hidden="true" />
      <form className="login-form" onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="login-code">Access code</label>
        <input
          id="login-code"
          className="input input-lg"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your code"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
          autoFocus
          required
        />
        {error
          ? <p className="form-error" role="alert">{error}</p>
          : <p className="field-hint">You stay signed in on this device for 30 days.</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={loading || !password}>
          <span>{loading ? 'Unlocking…' : 'Unlock'}</span>
        </button>
      </form>
    </main>
  );
}

export default Login;
