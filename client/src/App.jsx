import React, { useState, useEffect, useCallback } from 'react';
import Dashboard from './components/Dashboard';
import FuelLog from './components/FuelLog';
import MaintenanceLog from './components/MaintenanceLog';
import MaintenancePlanner from './components/MaintenancePlanner';
import SpecsSheet from './components/SpecsSheet';
import Login from './components/Login';
import TabBar from './components/TabBar';
import { apiFetch, getToken, setToken, clearToken, UNAUTHORIZED_EVENT } from './api';

const EMPTY_DASHBOARD = {
  currentOdometer: 0,
  totalFuelCost: 0,
  totalMaintenanceCost: 0,
  fuelEntriesCount: 0,
  maintenanceEntriesCount: 0,
  averageMileage: 0,
  isEstimatedMileage: false
};
const EMPTY_PLANNER = { currentOdometer: 0, tasks: [] };

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  // Why the current tab was opened, e.g. 'log' to focus the fill-up form.
  const [intent, setIntent] = useState(null);
  const [authToken, setAuthToken] = useState(getToken());
  const [dashboardData, setDashboardData] = useState(EMPTY_DASHBOARD);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [plannerData, setPlannerData] = useState(EMPTY_PLANNER);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  // Drop back to the login screen when apiFetch reports the token was rejected.
  useEffect(() => {
    const onUnauthorized = () => setAuthToken(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [dashRes, fuelRes, maintRes, plannerRes] = await Promise.all([
        apiFetch('/api/dashboard'),
        apiFetch('/api/fuel'),
        apiFetch('/api/maintenance'),
        apiFetch('/api/planner')
      ]);
      if (!dashRes.ok || !fuelRes.ok || !maintRes.ok || !plannerRes.ok) {
        throw new Error('The server answered with an error.');
      }
      const [dashData, fuelData, maintData, plannerVal] = await Promise.all([
        dashRes.json(), fuelRes.json(), maintRes.json(), plannerRes.json()
      ]);
      setDashboardData(dashData);
      setFuelLogs(fuelData);
      setMaintenanceLogs(maintData);
      setPlannerData(plannerVal);
      setLoaded(true);
    } catch (err) {
      console.error(err);
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (authToken) fetchData();
  }, [authToken, fetchData]);

  const go = useCallback((tab, nextIntent = null) => {
    setActiveTab(tab);
    setIntent(nextIntent);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleLoginSuccess = (token) => {
    setToken(token);
    setAuthToken(token);
  };

  const handleLogout = useCallback(() => {
    clearToken();
    setAuthToken(null);
    setLoaded(false);
    setActiveTab('dashboard');
    setDashboardData(EMPTY_DASHBOARD);
    setFuelLogs([]);
    setMaintenanceLogs([]);
    setPlannerData(EMPTY_PLANNER);
  }, []);

  if (!authToken) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  if (!loaded) {
    return (
      <main className="screen-state">
        <p className="screen-title">{error ? 'No connection' : 'ONYX'}</p>
        <p className="screen-text" role={error ? 'alert' : 'status'}>
          {error
            ? 'Onyx could not reach its server. Check that it is running, then try again.'
            : 'Loading your log…'}
        </p>
        {error && (
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={fetchData}><span>Try again</span></button>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}><span>Log out</span></button>
          </div>
        )}
      </main>
    );
  }

  const nav = { active: activeTab, go, logout: handleLogout };
  const odo = dashboardData.currentOdometer;

  let page;
  switch (activeTab) {
    case 'fuel':
      page = (
        <FuelLog
          nav={nav}
          logs={fuelLogs}
          average={dashboardData.averageMileage}
          isEstimated={dashboardData.isEstimatedMileage}
          currentOdo={odo}
          refresh={fetchData}
          intent={intent}
        />
      );
      break;
    case 'maintenance':
      page = <MaintenanceLog nav={nav} logs={maintenanceLogs} tasks={plannerData.tasks} currentOdo={odo} refresh={fetchData} />;
      break;
    case 'planner':
      page = <MaintenancePlanner nav={nav} data={plannerData} currentOdo={odo} refresh={fetchData} />;
      break;
    case 'specs':
      page = <SpecsSheet nav={nav} />;
      break;
    default:
      page = (
        <Dashboard
          nav={nav}
          data={dashboardData}
          fuelLogs={fuelLogs}
          maintLogs={maintenanceLogs}
          plannerData={plannerData}
          refresh={fetchData}
        />
      );
  }

  return (
    <>
      <main>{page}</main>
      <TabBar active={activeTab} go={go} />
      {error && (
        <div className="toast" role="alert">
          <span>Could not refresh your data.</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={fetchData}><span>Retry</span></button>
        </div>
      )}
    </>
  );
}

export default App;
