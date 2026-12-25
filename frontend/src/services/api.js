import axios, { AxiosError } from 'axios';
import { demoMenu, demoTables, demoTimeSlots } from './demoData.js';

const apiUrl = import.meta.env.VITE_API_URL;
const isGitHubPages =
  typeof window !== 'undefined' &&
  window.location.hostname.includes('github.io');

export const isStaticDemo =
  isGitHubPages || (import.meta.env.PROD && !apiUrl);

function createResponse(config, data, status = 200) {
  return {
    data,
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: {},
    config,
    request: null,
  };
}

function parseRequestData(data) {
  return typeof data === 'string' ? JSON.parse(data) : data || {};
}

function createDemoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const path = new URL(config.url || '', window.location.origin).pathname.replace(/\/+$/, '');

  if (method === 'get' && path.endsWith('/menu')) {
    return Promise.resolve(createResponse(config, demoMenu));
  }

  if (method === 'get' && path.endsWith('/reservations/availability')) {
    const { date, zone, guests = 1 } = config.params || {};
    const tables = demoTables.filter(
      (table) => table.zone === zone && table.capacity >= Number(guests),
    );

    return Promise.resolve(
      createResponse(config, {
        date,
        tables,
        timeSlots: demoTimeSlots,
        booked: [],
      }),
    );
  }

  if (method === 'post' && path.endsWith('/reservations')) {
    const reservation = parseRequestData(config.data);
    const table = demoTables.find((item) => item._id === reservation.tableId);
    const preOrder = (reservation.preOrder || []).map(({ menuItemId, qty }) => {
      const item = demoMenu.find((menuItem) => menuItem._id === menuItemId);
      return {
        menuItem: menuItemId,
        name: item?.name || 'Menu item',
        price: item?.price || 0,
        qty,
      };
    });

    return Promise.resolve(
      createResponse(
        config,
        {
          ...reservation,
          _id: `demo-${Date.now()}`,
          bookingId: `DEMO-${Date.now().toString(36).toUpperCase()}`,
          table: table || { tableNumber: 'Demo table' },
          preOrder,
          totalPreOrderAmount: preOrder.reduce(
            (total, item) => total + item.price * item.qty,
            0,
          ),
          status: 'Demo',
        },
        201,
      ),
    );
  }

  const response = createResponse(config, {
    message: 'This action is unavailable in the static demo.',
  }, 503);
  return Promise.reject(
    new AxiosError(
      response.data.message,
      AxiosError.ERR_BAD_RESPONSE,
      config,
      null,
      response,
    ),
  );
}

const api = axios.create({
  baseURL: isStaticDemo ? '' : apiUrl || 'http://localhost:5000/api',
  ...(isStaticDemo ? { adapter: createDemoAdapter } : {}),
});

export default api;
