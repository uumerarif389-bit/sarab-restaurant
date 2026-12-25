import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock3,
  DoorOpen,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api, { isStaticDemo } from '../services/api';

const TABLE_QUERY_KEY = ['admin', 'tables'];
const RESERVATION_QUERY_KEY = ['admin', 'reservations'];
const RESERVATION_STATUSES = ['Pending', 'Confirmed', 'Seated', 'Completed', 'Cancelled'];

function getKarachiToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getSocketServerUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return new URL(apiUrl, window.location.origin).origin;
}

function makeWeeklyChartData(reservations, today) {
  const todayAtNoon = new Date(`${today}T12:00:00.000Z`);

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(todayAtNoon);
    day.setUTCDate(day.getUTCDate() - (6 - index));
    const date = day.toISOString().slice(0, 10);

    return {
      date,
      day: new Intl.DateTimeFormat('en-PK', {
        weekday: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(day),
      bookings: reservations.filter(
        (reservation) => reservation.date === date && reservation.status !== 'Cancelled',
      ).length,
    };
  });
}

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function AdminPage() {
  const queryClient = useQueryClient();
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem('adminToken') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [dashboardError, setDashboardError] = useState('');
  const [walkInError, setWalkInError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [walkInLoading, setWalkInLoading] = useState(false);
  const [updatingTableId, setUpdatingTableId] = useState('');
  const [updatingReservationId, setUpdatingReservationId] = useState('');
  const [realtimeStatus, setRealtimeStatus] = useState('offline');
  const [filterDate, setFilterDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const today = useMemo(getKarachiToday, []);
  const [walkIn, setWalkIn] = useState({
    tableId: '',
    guests: '2',
    date: today,
    timeSlot: '18:00 - 20:00',
    customerName: '',
    phone: '',
  });

  const expireAdminSession = useCallback(() => {
    localStorage.removeItem('adminToken');
    setAdminToken('');
    setLoginError('Your admin session expired. Please log in again.');
    queryClient.removeQueries({ queryKey: ['admin'] });
  }, [queryClient]);

  const tablesQuery = useQuery({
    queryKey: TABLE_QUERY_KEY,
    enabled: Boolean(adminToken),
    retry: false,
    staleTime: 15_000,
    queryFn: async ({ signal }) => {
      const { data } = await api.get('/admin/tables', {
        headers: { Authorization: `Bearer ${adminToken}` },
        signal,
      });
      return data;
    },
  });

  const reservationsQuery = useQuery({
    queryKey: RESERVATION_QUERY_KEY,
    enabled: Boolean(adminToken),
    retry: false,
    staleTime: 15_000,
    queryFn: async ({ signal }) => {
      const { data } = await api.get('/admin/reservations', {
        headers: { Authorization: `Bearer ${adminToken}` },
        signal,
      });
      return data;
    },
  });

  const tables = tablesQuery.data || [];
  const reservations = reservationsQuery.data || [];

  useEffect(() => {
    if (
      tablesQuery.error?.response?.status === 401
      || reservationsQuery.error?.response?.status === 401
    ) {
      expireAdminSession();
    }
  }, [expireAdminSession, reservationsQuery.error, tablesQuery.error]);

  useEffect(() => {
    if (!adminToken || isStaticDemo) {
      setRealtimeStatus('offline');
      return undefined;
    }

    setRealtimeStatus('connecting');
    const socket = io(getSocketServerUrl(), {
      auth: { token: adminToken },
      reconnection: true,
    });
    const onConnect = () => setRealtimeStatus('live');
    const onDisconnect = () => setRealtimeStatus('reconnecting');
    const onDashboardUpdate = () => {
      queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RESERVATION_QUERY_KEY });
    };
    const onConnectionError = (error) => {
      if (error.message === 'Unauthorized') {
        expireAdminSession();
        return;
      }
      setRealtimeStatus('reconnecting');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('dashboard:update', onDashboardUpdate);
    socket.on('connect_error', onConnectionError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('dashboard:update', onDashboardUpdate);
      socket.off('connect_error', onConnectionError);
      socket.disconnect();
    };
  }, [adminToken, expireAdminSession, queryClient]);

  const totalTables = tables.length;
  const availableTables = tables.filter((table) => table.status === 'Available').length;
  const reservedTables = tables.filter((table) => table.status === 'Reserved').length;
  const occupiedTables = tables.filter((table) => table.status === 'Occupied').length;
  const todayReservations = reservations.filter(
    (reservation) => reservation.date === today && reservation.status !== 'Cancelled',
  );
  const todayGuests = todayReservations.reduce(
    (total, reservation) => total + Number(reservation.guests || 0),
    0,
  );
  const pendingReservations = reservations.filter(
    (reservation) => reservation.status === 'Pending',
  ).length;
  const chartData = useMemo(
    () => makeWeeklyChartData(reservations, today),
    [reservations, today],
  );

  const filteredReservations = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return reservations.filter((reservation) => {
      const matchesDate = !filterDate || reservation.date === filterDate;
      const matchesStatus = statusFilter === 'All statuses'
        || reservation.status === statusFilter;
      const tableNumber = reservation.table?.tableNumber || '';
      const matchesSearch = !search || [
        reservation.bookingId,
        reservation.customerName,
        reservation.phone,
        tableNumber,
        reservation.zone,
      ].some((value) => String(value || '').toLowerCase().includes(search));

      return matchesDate && matchesStatus && matchesSearch;
    });
  }, [filterDate, reservations, searchTerm, statusFilter]);

  const stats = [
    { label: "Today's bookings", value: todayReservations.length, icon: CalendarDays, tone: 'gold' },
    { label: 'Guests today', value: todayGuests, icon: Users, tone: 'blue' },
    { label: 'Total tables', value: totalTables, icon: DoorOpen, tone: 'gold' },
    { label: 'Available', value: availableTables, icon: Check, tone: 'green' },
    { label: 'Reserved', value: reservedTables, icon: Clock3, tone: 'yellow' },
    { label: 'Occupied', value: occupiedTables, icon: Users, tone: 'red' },
    { label: 'Pending bookings', value: pendingReservations, icon: CircleDollarSign, tone: 'blue' },
  ];

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const { data } = await api.post('/admin/login', { email, password });
      localStorage.setItem('adminToken', data.token);
      setAdminToken(data.token);
      setPassword('');
      setLoginError('');
      toast.success('Welcome to the admin dashboard.');
    } catch (error) {
      setLoginError(getErrorMessage(error, 'Unable to log in. Please try again.'));
    } finally {
      setLoginLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('adminToken');
    setAdminToken('');
    setPassword('');
    queryClient.removeQueries({ queryKey: ['admin'] });
    toast.success('You have been logged out.');
  }

  function handleApiError(error, fallback) {
    if (error.response?.status === 401) {
      expireAdminSession();
      return 'Your admin session expired. Please log in again.';
    }
    return getErrorMessage(error, fallback);
  }

  async function refreshDashboard() {
    setDashboardError('');
    const results = await Promise.all([
      tablesQuery.refetch(),
      reservationsQuery.refetch(),
    ]);
    const failedRefresh = results.find((result) => result.error);

    if (failedRefresh) {
      setDashboardError(getErrorMessage(failedRefresh.error, 'Could not refresh the dashboard.'));
      return;
    }
    toast.success('Dashboard refreshed.');
  }

  async function updateTableStatus(tableId, status) {
    setUpdatingTableId(tableId);
    setDashboardError('');
    try {
      await api.patch(
        `/admin/tables/${tableId}`,
        { status },
        { headers: { Authorization: `Bearer ${adminToken}` } },
      );
      queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY });
      toast.success('Table status updated.');
    } catch (error) {
      setDashboardError(handleApiError(error, 'Could not update table status.'));
    } finally {
      setUpdatingTableId('');
    }
  }

  async function updateReservationStatus(reservationId, status) {
    setUpdatingReservationId(reservationId);
    setDashboardError('');
    try {
      await api.patch(
        `/admin/reservations/${reservationId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${adminToken}` } },
      );
      queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RESERVATION_QUERY_KEY });
      toast.success(`Reservation ${status.toLowerCase()}.`);
    } catch (error) {
      setDashboardError(handleApiError(error, 'Could not update reservation status.'));
    } finally {
      setUpdatingReservationId('');
    }
  }

  async function createWalkIn(event) {
    event.preventDefault();
    setWalkInError('');
    setWalkInLoading(true);

    try {
      await api.post(
        '/admin/walk-in',
        { ...walkIn, guests: Number(walkIn.guests) },
        { headers: { Authorization: `Bearer ${adminToken}` } },
      );
      setWalkIn((current) => ({
        ...current,
        tableId: '',
        customerName: '',
        phone: '',
      }));
      queryClient.invalidateQueries({ queryKey: TABLE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: RESERVATION_QUERY_KEY });
      toast.success('Walk-in reservation created.');
    } catch (error) {
      setWalkInError(handleApiError(error, 'Could not create the walk-in reservation.'));
    } finally {
      setWalkInLoading(false);
    }
  }

  if (!adminToken) {
    return (
      <main className="admin-login-page">
        <form className="admin-login-card" onSubmit={handleLogin}>
          <span className="admin-eyebrow">SARAB · MANAGEMENT</span>
          <h1>Sarab Admin</h1>
          <p>Sign in to manage tables and reservations.</p>
          {loginError && <div className="admin-alert" role="alert">{loginError}</div>}
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            placeholder="admin@sarab.pk"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <button className="admin-primary-button admin-login-submit" type="submit" disabled={loginLoading}>
            {loginLoading ? <LoaderCircle className="admin-spin" size={17} /> : null}
            {loginLoading ? 'Signing in...' : 'Sign In'}
          </button>
          <Link to="/" className="admin-login-back">Back to Sarab</Link>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-container">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">SARAB · MANAGEMENT</span>
            <h1>Sarab Admin Dashboard</h1>
            <p>Live overview of your restaurant operations.</p>
          </div>
          <div className="admin-header-actions">
            <span className={`admin-live-status is-${realtimeStatus}`} aria-live="polite">
              {realtimeStatus === 'live' ? <Wifi size={15} /> : <WifiOff size={15} />}
              {realtimeStatus === 'live' ? 'Live updates on' : realtimeStatus === 'connecting' ? 'Connecting' : 'Reconnecting'}
            </span>
            <button className="admin-outline-button" type="button" onClick={refreshDashboard}>
              <RefreshCw size={16} />
              Refresh
            </button>
            <Link to="/" className="admin-outline-button">Back to Site</Link>
            <button className="admin-logout-button" type="button" onClick={handleLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </header>

        {dashboardError && <div className="admin-alert" role="alert">{dashboardError}</div>}
        {!dashboardError && tablesQuery.isError && (
          <div className="admin-alert" role="alert">
            {getErrorMessage(tablesQuery.error, 'Could not load tables.')}
          </div>
        )}
        {!dashboardError && reservationsQuery.isError && (
          <div className="admin-alert" role="alert">
            {getErrorMessage(reservationsQuery.error, 'Could not load reservations.')}
          </div>
        )}

        <section className="admin-stats-grid" aria-label="Restaurant statistics">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <article className={`admin-stat-card tone-${tone}`} key={label}>
              <span className="admin-stat-icon"><Icon size={18} /></span>
              <div>
                <span className="admin-stat-label">{label}</span>
                <strong>{tablesQuery.isLoading || reservationsQuery.isLoading ? '—' : value}</strong>
              </div>
            </article>
          ))}
        </section>

        <section className="admin-panel admin-chart-panel">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">THE LAST SEVEN DAYS</span>
              <h2>Bookings overview</h2>
            </div>
            <span className="admin-chart-caption">Asia/Karachi</span>
          </div>
          {reservationsQuery.isLoading && reservations.length === 0 ? (
            <div className="admin-chart-loading"><LoaderCircle className="admin-spin" size={20} /> Loading bookings...</div>
          ) : (
            <div className="admin-chart-wrap" role="img" aria-label="Bookings per day for the last seven days">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid stroke="#303030" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#aaa', fontSize: 12 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#888', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: 'rgba(212, 175, 55, 0.08)' }}
                    contentStyle={{ background: '#171717', border: '1px solid #493d1e', borderRadius: 10, color: '#f5f5f5' }}
                    labelStyle={{ color: '#d4af37' }}
                    formatter={(value) => [value, 'Bookings']}
                  />
                  <Bar dataKey="bookings" fill="#d4af37" radius={[5, 5, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">DINING ROOM</span>
              <h2>Live Table Status</h2>
            </div>
            <span className="admin-panel-count">{totalTables} tables</span>
          </div>
          {tablesQuery.isLoading ? (
            <div className="admin-empty-state"><LoaderCircle className="admin-spin" size={20} /> Loading tables...</div>
          ) : tables.length === 0 ? (
            <div className="admin-empty-state">No tables found. Add tables to your restaurant setup.</div>
          ) : (
            <div className="admin-tables-grid">
              {tables.map((table) => (
                <article className="admin-table-card" key={table._id}>
                  <div className="admin-table-card-top">
                    <strong>{table.tableNumber}</strong>
                    <span className={`admin-status-badge status-${table.status.toLowerCase()}`}>{table.status}</span>
                  </div>
                  <span>{table.zone}</span>
                  <small>Capacity: {table.capacity} guests</small>
                  <label className="admin-table-status-control">
                    <span className="visually-hidden">Change status for {table.tableNumber}</span>
                    <select
                      value={table.status}
                      onChange={(event) => updateTableStatus(table._id, event.target.value)}
                      disabled={updatingTableId === table._id}
                    >
                      <option>Available</option>
                      <option>Reserved</option>
                      <option>Occupied</option>
                    </select>
                  </label>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel admin-walkin-panel">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">AT THE DOOR</span>
              <h2>Add Walk-in Guest</h2>
            </div>
          </div>
          <form className="admin-walkin-form" onSubmit={createWalkIn}>
            <label>
              Table
              <select
                value={walkIn.tableId}
                onChange={(event) => setWalkIn({ ...walkIn, tableId: event.target.value })}
                required
              >
                <option value="">Select an available table</option>
                {tables.filter((table) => table.status === 'Available').map((table) => (
                  <option key={table._id} value={table._id}>
                    {table.tableNumber} · {table.zone} · {table.capacity} seats
                  </option>
                ))}
              </select>
            </label>
            <label>
              Guests
              <input
                type="number"
                min="1"
                max="8"
                value={walkIn.guests}
                onChange={(event) => setWalkIn({ ...walkIn, guests: event.target.value })}
                required
              />
            </label>
            <label>
              Date
              <input
                type="date"
                min={today}
                value={walkIn.date}
                onChange={(event) => setWalkIn({ ...walkIn, date: event.target.value })}
                required
              />
            </label>
            <label>
              Time slot
              <select
                value={walkIn.timeSlot}
                onChange={(event) => setWalkIn({ ...walkIn, timeSlot: event.target.value })}
                required
              >
                <option>13:00 - 15:00</option>
                <option>15:00 - 17:00</option>
                <option>18:00 - 20:00</option>
                <option>20:00 - 22:00</option>
                <option>22:00 - 00:00</option>
              </select>
            </label>
            <label>
              Customer name
              <input
                value={walkIn.customerName}
                onChange={(event) => setWalkIn({ ...walkIn, customerName: event.target.value })}
                autoComplete="name"
                required
              />
            </label>
            <label>
              Phone
              <input
                type="tel"
                value={walkIn.phone}
                onChange={(event) => setWalkIn({ ...walkIn, phone: event.target.value })}
                autoComplete="tel"
                required
              />
            </label>
            <button className="admin-primary-button" type="submit" disabled={walkInLoading}>
              {walkInLoading ? <LoaderCircle className="admin-spin" size={17} /> : null}
              {walkInLoading ? 'Adding guest...' : 'Add Walk-in'}
            </button>
          </form>
          {walkInError && <div className="admin-alert" role="alert">{walkInError}</div>}
        </section>

        <section className="admin-panel admin-reservations-panel">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">GUEST BOOKINGS</span>
              <h2>Reservations</h2>
            </div>
            <span className="admin-panel-count">{filteredReservations.length} shown</span>
          </div>
          <div className="admin-filter-controls">
            <label className="admin-search-control">
              <Search size={17} aria-hidden="true" />
              <span className="visually-hidden">Search reservations</span>
              <input
                type="search"
                placeholder="Search guest, booking, table..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>
            <label className="admin-date-control">
              <span className="visually-hidden">Filter by date</span>
              <input
                type="date"
                value={filterDate}
                onChange={(event) => setFilterDate(event.target.value)}
              />
            </label>
            <label className="admin-status-control">
              <span className="visually-hidden">Filter by status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option>All statuses</option>
                {RESERVATION_STATUSES.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>
          {reservationsQuery.isLoading ? (
            <div className="admin-empty-state"><LoaderCircle className="admin-spin" size={20} /> Loading reservations...</div>
          ) : filteredReservations.length === 0 ? (
            <div className="admin-empty-state">No reservations match these filters.</div>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-reservations-table">
                <thead>
                  <tr>
                    <th>Booking</th>
                    <th>Customer</th>
                    <th>Table / Zone</th>
                    <th>Date / Slot</th>
                    <th>Guests</th>
                    <th>Pre-order</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReservations.map((reservation) => (
                    <tr key={reservation._id}>
                      <td><strong>{reservation.bookingId}</strong></td>
                      <td>{reservation.customerName}<small>{reservation.phone}</small></td>
                      <td>{reservation.table?.tableNumber || '—'}<small>{reservation.zone}</small></td>
                      <td>{reservation.date}<small>{reservation.timeSlot}</small></td>
                      <td>{reservation.guests}</td>
                      <td>PKR {Number(reservation.totalPreOrderAmount || 0).toLocaleString()}</td>
                      <td>{reservation.source}</td>
                      <td>
                        <span className={`admin-status-badge status-${reservation.status.toLowerCase()}`}>
                          {reservation.status}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          {reservation.status === 'Pending' && (
                            <button type="button" onClick={() => updateReservationStatus(reservation._id, 'Confirmed')} disabled={updatingReservationId === reservation._id}>
                              Confirm
                            </button>
                          )}
                          {reservation.status !== 'Seated' && !['Completed', 'Cancelled'].includes(reservation.status) && (
                            <button type="button" onClick={() => updateReservationStatus(reservation._id, 'Seated')} disabled={updatingReservationId === reservation._id}>
                              Seat
                            </button>
                          )}
                          {reservation.status === 'Seated' && (
                            <button type="button" onClick={() => updateReservationStatus(reservation._id, 'Completed')} disabled={updatingReservationId === reservation._id}>
                              Complete
                            </button>
                          )}
                          {!['Completed', 'Cancelled'].includes(reservation.status) && (
                            <button type="button" className="is-danger" onClick={() => updateReservationStatus(reservation._id, 'Cancelled')} disabled={updatingReservationId === reservation._id}>
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default AdminPage;
