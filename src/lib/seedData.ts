import {
  mockDepartments,
  mockEmployees,
  mockPackages,
  mockActivities,
  mockSchedules,
  mockTourists,
  mockBookings,
  mockTickets,
  mockVisaDocs,
  mockPermits,
  mockNotifications,
  mockVehicles,
  mockHotels,
  mockHotelReservations,
  mockHotelLetters,
  mockRentalLetters,
  mockMessageChannels,
  mockMessages,
  mockFinancialTransactions,
  mockFinancialInvoices,
  mockExpenseReceipts,
} from '../mockData';

/**
 * The optional starter dataset, keyed by the collection names the API stores.
 * It is only ever written into collections that are still completely empty.
 */
export const STARTER_COLLECTIONS: Record<string, any[]> = {
  departments: mockDepartments,
  employees: mockEmployees,
  packages: mockPackages,
  activities: mockActivities,
  schedules: mockSchedules,
  tourists: mockTourists,
  bookings: mockBookings,
  tickets: mockTickets,
  visaDocs: mockVisaDocs,
  permits: mockPermits,
  notifications: mockNotifications,
  vehicles: mockVehicles,
  hotels: mockHotels,
  reservations: mockHotelReservations,
  hotelLetters: mockHotelLetters,
  rentalLetters: mockRentalLetters,
  channels: mockMessageChannels,
  messages: mockMessages,
  financialTransactions: mockFinancialTransactions,
  financialInvoices: mockFinancialInvoices,
  receipts: mockExpenseReceipts,
};

/**
 * The ids the starter dataset occupies, per collection. Clearing sends this so
 * the server removes the sample records and nothing else — anything the agency
 * has entered itself keeps its place.
 */
export const STARTER_IDS: Record<string, string[]> = Object.fromEntries(
  Object.entries(STARTER_COLLECTIONS).map(([collection, rows]) => [
    collection,
    rows.map((row) => row?.id).filter((id): id is string => Boolean(id)),
  ]),
);

/** How many records the starter dataset holds in total. */
export const STARTER_RECORD_COUNT = Object.values(STARTER_IDS).reduce(
  (total, ids) => total + ids.length,
  0,
);

/**
 * How many sample records are still present in a loaded workspace, so the
 * clear-data screen can tell the CEO exactly what it is about to remove.
 */
export function countSampleRecords(collections: Record<string, any[]>): number {
  return Object.entries(STARTER_IDS).reduce((total, [collection, ids]) => {
    const present = new Set((collections[collection] ?? []).map((row) => row?.id));
    return total + ids.filter((id) => present.has(id)).length;
  }, 0);
}
