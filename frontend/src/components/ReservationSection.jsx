import { useEffect, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Crown,
  Minus,
  Plus,
  Snowflake,
  Sparkles,
  UsersRound,
} from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import 'react-day-picker/style.css';
import toast from 'react-hot-toast';
import api, { isStaticDemo } from '../services/api.js';
import ReservationPass from './ReservationPass.jsx';

const zones = ['Indoor AC', 'Rooftop', 'VIP Booth'];
const specialRequestOptions = ['Birthday setup', 'High chair'];
const reservationSteps = [
  { number: 1, title: 'Date & Guests' },
  { number: 2, title: 'Choose a Table' },
  { number: 3, title: 'Pre-order' },
  { number: 4, title: 'Your Details' },
  { number: 5, title: 'Confirm' },
];
const emptyAvailability = { tables: [], timeSlots: [], booked: [] };

function getKarachiToday() {
  const dateParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const dateValues = Object.fromEntries(
    dateParts.map(({ type, value }) => [type, value]),
  );

  return `${dateValues.year}-${dateValues.month}-${dateValues.day}`;
}

function dateStringToLocalDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function localDateToDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidDate(date, today) {
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < today
  ) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}

function formatPrice(price) {
  return `PKR ${new Intl.NumberFormat('en-PK', {
    maximumFractionDigits: 0,
  }).format(price)}`;
}

function formatBookingDate(date) {
  if (!date) return 'Choose a date';

  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function formatCompactBookingDate(date) {
  if (!date) return 'Choose a date';

  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function FieldError({ error, id }) {
  if (!error) return null;

  return (
    <p className="booking-field-error" id={id} role="alert">
      {error.message}
    </p>
  );
}

function getTableId(table) {
  return String(
    typeof table === 'object' && table !== null ? table._id : table,
  );
}

function ReservationSection() {
  const [today] = useState(getKarachiToday);
  const [currentStep, setCurrentStep] = useState(1);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [datePickerPlacement, setDatePickerPlacement] = useState('below');
  const [preOrder, setPreOrder] = useState({});
  const [reservation, setReservation] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const datePickerRef = useRef(null);
  const dateButtonRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isDatePickerOpen) return undefined;

    function updateDatePickerPlacement() {
      const buttonBounds = dateButtonRef.current?.getBoundingClientRect();
      if (!buttonBounds) return;

      const roomBelow = window.innerHeight - buttonBounds.bottom;
      setDatePickerPlacement(
        roomBelow < 320 && buttonBounds.top > 320 ? 'above' : 'below',
      );
    }

    updateDatePickerPlacement();
    window.addEventListener('resize', updateDatePickerPlacement);

    return () => {
      window.removeEventListener('resize', updateDatePickerPlacement);
    };
  }, [isDatePickerOpen]);

  useEffect(() => {
    if (!isDatePickerOpen) return undefined;

    function handlePointerDown(event) {
      if (!datePickerRef.current?.contains(event.target)) {
        setIsDatePickerOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsDatePickerOpen(false);
        dateButtonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDatePickerOpen]);

  const reservationSchema = useMemo(
    () =>
      z.object({
        date: z.string().refine(
          (date) => isValidDate(date, today),
          'Choose today or a future date.',
        ),
        zone: z.enum(zones),
        guests: z.number().int().min(1, 'At least 1 guest is required.').max(
          8,
          'Bookings are limited to 8 guests.',
        ),
        tableId: z.string().min(1, 'Choose an available table.'),
        timeSlot: z.string().min(1, 'Choose an available time slot.'),
        customerName: z
          .string()
          .trim()
          .min(2, 'Enter your full name.')
          .max(100, 'Name must be 100 characters or fewer.'),
        phone: z
          .string()
          .trim()
          .refine(
            (value) =>
              /^\+?[0-9][0-9\s()-]*[0-9]$/.test(value) &&
              value.replace(/\D/g, '').length >= 7 &&
              value.replace(/\D/g, '').length <= 15,
            'Enter a valid phone number.',
          ),
        email: z
          .string()
          .trim()
          .refine(
            (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
            'Enter a valid email address.',
          ),
        specialRequests: z.array(z.enum(specialRequestOptions)),
        notes: z.string().max(500, 'Notes must be 500 characters or fewer.'),
      }),
    [today],
  );

  const {
    register,
    watch,
    setValue,
    trigger,
    setError,
    clearErrors,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(reservationSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      date: today,
      zone: zones[0],
      guests: 2,
      tableId: '',
      timeSlot: '',
      customerName: '',
      phone: '',
      email: '',
      specialRequests: [],
      notes: '',
    },
  });

  const [
    date,
    zone,
    guests,
    selectedTableId,
    timeSlot,
    specialRequests,
    customerName,
    phone,
    email,
    notes,
  ] = watch([
    'date',
    'zone',
    'guests',
    'tableId',
    'timeSlot',
    'specialRequests',
    'customerName',
    'phone',
    'email',
    'notes',
  ]);

  const availabilityEnabled =
    isValidDate(date, today) &&
    zones.includes(zone) &&
    Number.isInteger(guests) &&
    guests >= 1 &&
    guests <= 8;
  const availabilityKey = ['reservationAvailability', date, zone, guests];
  const availabilityQuery = useQuery({
    queryKey: availabilityKey,
    enabled: availabilityEnabled,
    staleTime: 15_000,
    queryFn: async ({ signal }) => {
      const response = await api.get('/reservations/availability', {
        params: { date, zone, guests },
        signal,
      });
      const data = response.data;

      if (
        !Array.isArray(data.tables) ||
        !Array.isArray(data.timeSlots) ||
        !Array.isArray(data.booked)
      ) {
        throw new Error('Table availability returned an unexpected response.');
      }

      return data;
    },
  });
  const availability = availabilityQuery.data || emptyAvailability;

  const menuQuery = useQuery({
    queryKey: ['menu'],
    enabled: currentStep >= 3,
    queryFn: async ({ signal }) => {
      const response = await api.get('/menu', { signal });
      if (!Array.isArray(response.data)) {
        throw new Error('The menu response was not in the expected format.');
      }
      return response.data;
    },
  });
  const menuItems = menuQuery.data || [];

  const selectedTable = availability.tables.find(
    (table) => String(table._id) === selectedTableId,
  );
  const selectedPreOrder = useMemo(
    () =>
      menuItems
        .filter((item) => preOrder[item._id])
        .map((item) => ({ ...item, qty: preOrder[item._id] })),
    [menuItems, preOrder],
  );
  const preOrderTotal = selectedPreOrder.reduce(
    (total, item) => total + item.price * item.qty,
    0,
  );
  const progress = ((currentStep - 1) / (reservationSteps.length - 1)) * 100;

  const reservationMutation = useMutation({
    mutationFn: (payload) => api.post('/reservations', payload),
  });

  function isTableBookedForSlot(tableId, slot) {
    return availability.booked.some(
      (booking) =>
        getTableId(booking.table) === String(tableId) &&
        booking.timeSlot === slot,
    );
  }

  function isTableFullyBooked(table) {
    return (
      availability.timeSlots.length > 0 &&
      availability.timeSlots.every((slot) =>
        isTableBookedForSlot(table._id, slot),
      )
    );
  }

  function changeDate(nextDate) {
    setValue('date', nextDate, { shouldDirty: true, shouldValidate: true });
    setValue('tableId', '', { shouldDirty: true, shouldValidate: false });
    setValue('timeSlot', '', { shouldDirty: true, shouldValidate: false });
    clearErrors(['tableId', 'timeSlot']);
    setSubmitError('');
  }

  function changeZone(nextZone) {
    setValue('zone', nextZone, { shouldDirty: true, shouldValidate: true });
    setValue('tableId', '', { shouldDirty: true, shouldValidate: false });
    setValue('timeSlot', '', { shouldDirty: true, shouldValidate: false });
    clearErrors(['tableId', 'timeSlot']);
    setSubmitError('');
  }

  function changeGuests(event) {
    setValue('guests', Number(event.target.value), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue('tableId', '', { shouldDirty: true, shouldValidate: false });
    setValue('timeSlot', '', { shouldDirty: true, shouldValidate: false });
    clearErrors(['tableId', 'timeSlot']);
    setSubmitError('');
  }

  function selectTable(table) {
    setValue('tableId', String(table._id), {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue('timeSlot', '', { shouldDirty: true, shouldValidate: false });
    clearErrors(['tableId', 'timeSlot']);
    setSubmitError('');
  }

  function selectTimeSlot(slot) {
    setValue('timeSlot', slot, { shouldDirty: true, shouldValidate: true });
    clearErrors('timeSlot');
    setSubmitError('');
  }

  function toggleSpecialRequest(request) {
    const nextRequests = specialRequests.includes(request)
      ? specialRequests.filter((item) => item !== request)
      : [...specialRequests, request];
    setValue('specialRequests', nextRequests, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function changePreOrderQuantity(menuItemId, amount) {
    setPreOrder((current) => {
      const nextQuantity = (current[menuItemId] || 0) + amount;
      const updated = { ...current };

      if (nextQuantity < 1) {
        delete updated[menuItemId];
      } else {
        updated[menuItemId] = nextQuantity;
      }

      return updated;
    });
  }

  async function goToNextStep() {
    const fieldsByStep = {
      1: ['date', 'zone', 'guests'],
      2: ['tableId', 'timeSlot'],
      3: [],
      4: ['customerName', 'phone', 'email', 'specialRequests', 'notes'],
    };
    const fields = fieldsByStep[currentStep] || [];
    const valid = fields.length === 0 || (await trigger(fields));

    if (!valid) return;

    if (currentStep === 1) {
      if (!availabilityEnabled) return;
      if (availabilityQuery.isStale && !availabilityQuery.isFetching) {
        await availabilityQuery.refetch();
      }
    }

    if (currentStep === 2) {
      const tableExists = availability.tables.some(
        (table) => String(table._id) === selectedTableId,
      );

      if (!tableExists) {
        setError('tableId', {
          type: 'validate',
          message: 'Choose an available table.',
        });
        return;
      }

      if (
        !availability.timeSlots.includes(timeSlot) ||
        isTableBookedForSlot(selectedTableId, timeSlot)
      ) {
        setError('timeSlot', {
          type: 'validate',
          message: 'That time slot is no longer available. Choose another.',
        });
        return;
      }
    }

    setSubmitError('');
    setCurrentStep((step) => Math.min(step + 1, reservationSteps.length));
  }

  function goToPreviousStep() {
    setSubmitError('');
    setCurrentStep((step) => Math.max(step - 1, 1));
  }

  async function confirmReservation(values) {
    setSubmitError('');

    try {
      const response = await reservationMutation.mutateAsync({
        tableId: values.tableId,
        zone: values.zone,
        guests: values.guests,
        date: values.date,
        timeSlot: values.timeSlot,
        customerName: values.customerName.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        specialRequests: values.specialRequests,
        notes: values.notes.trim(),
        preOrder: selectedPreOrder.map((item) => ({
          menuItemId: item._id,
          qty: item.qty,
        })),
      });
      const savedReservation = response.data;
      setReservation({
        ...savedReservation,
        table:
          savedReservation.table && typeof savedReservation.table === 'object'
            ? savedReservation.table
            : selectedTable,
      });
      queryClient.setQueryData(availabilityKey, (current) =>
        current
          ? {
              ...current,
              booked: [
                ...current.booked,
                {
                  table: values.tableId,
                  tableNumber: selectedTable?.tableNumber,
                  zone: values.zone,
                  timeSlot: values.timeSlot,
                },
              ],
            }
          : current,
      );
      toast.success(
        isStaticDemo
          ? 'Demo reservation preview created; it was not sent.'
          : 'Your reservation request has been received.',
      );
    } catch (requestError) {
      if (requestError.response?.status === 409) {
        const message =
          'That table and time were just booked. Please choose another available slot.';
        setSubmitError(message);
        setCurrentStep(2);
        await queryClient.invalidateQueries({
          queryKey: ['reservationAvailability', date, zone, guests],
        });
        toast.error(message);
      } else {
        const message =
          requestError.response?.data?.message ||
          'The reservation could not be submitted. Please try again.';
        setSubmitError(message);
        toast.error(message);
      }
    }
  }

  function startAnotherBooking() {
    const defaults = {
      date: getKarachiToday(),
      zone: zones[0],
      guests: 2,
      tableId: '',
      timeSlot: '',
      customerName: '',
      phone: '',
      email: '',
      specialRequests: [],
      notes: '',
    };
    setReservation(null);
    setPreOrder({});
    setSubmitError('');
    setCurrentStep(1);
    reservationMutation.reset();
    reset(defaults);
    queryClient.invalidateQueries({ queryKey: ['reservationAvailability'] });
  }

  const selectedDate = isValidDate(date, today)
    ? dateStringToLocalDate(date)
    : undefined;

  return (
    <section
      className={`site-section site-booking ${currentStep === 1 ? 'is-date-step' : ''}`}
      id="reservation"
    >
      <div className="container">
        {reservation ? (
          <ReservationPass
            reservation={reservation}
            onNewBooking={startAnotherBooking}
          />
        ) : (
          <>
            <div className={`site-section-heading booking-intro ${currentStep === 1 ? 'is-compact' : ''}`}>
              <span className="site-eyebrow">Join us at Sarab · Asia/Karachi</span>
              <h2 className="site-section-title">
                Reserve your <em>table.</em>
              </h2>
              <p className="site-section-copy">
                Five thoughtful steps to an evening worth remembering. All
                reservation times are in Pakistan Standard Time.
              </p>
            </div>

            <div
              className={`booking-progress ${currentStep === 1 ? 'is-compact' : ''}`}
              aria-label="Reservation progress"
            >
              <div
                className="booking-progress-track"
                aria-hidden="true"
              >
                <span style={{ width: `${progress}%` }} />
              </div>
              {reservationSteps.map((step) => (
                <div
                  className={`booking-progress-step ${
                    currentStep === step.number ? 'is-current' : ''
                  } ${currentStep > step.number ? 'is-complete' : ''}`}
                  key={step.number}
                  aria-current={currentStep === step.number ? 'step' : undefined}
                >
                  <span className="booking-progress-number">
                    {currentStep > step.number ? (
                      <Check size={15} aria-hidden="true" />
                    ) : (
                      String(step.number).padStart(2, '0')
                    )}
                  </span>
                  <span className="booking-progress-title">{step.title}</span>
                </div>
              ))}
            </div>

            {submitError && (
              <p className="booking-message booking-error wizard-global-error" role="alert">
                {submitError}
              </p>
            )}

            <form
              className="reservation-wizard"
              noValidate
              onSubmit={handleSubmit(confirmReservation)}
            >
              <div className="wizard-layout">
                <div className={`wizard-main ${currentStep === 1 ? 'is-date-step' : ''}`}>
                  <AnimatePresence mode="wait">
                    <motion.section
                      className={`wizard-step-panel ${
                        currentStep === 1
                          ? 'is-date-step'
                          : currentStep === 2
                            ? 'is-table-step'
                            : ''
                      }`}
                      key={currentStep}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      aria-labelledby={`booking-step-title-${currentStep}`}
                    >
                      {currentStep === 1 && (
                        <>
                          <div className="wizard-step-heading">
                            <span className="booking-step">01</span>
                            <div>
                              <h3 id="booking-step-title-1">Set the scene</h3>
                              <p>Choose your preferred setting, date, and party size.</p>
                            </div>
                          </div>

                          <fieldset className="booking-fieldset">
                            <legend className="booking-label">Choose your dining zone</legend>
                            <div className="zone-choice-grid">
                              {zones.map((zoneOption) => {
                                const ZoneIcon =
                                  zoneOption === 'Indoor AC'
                                    ? Snowflake
                                    : zoneOption === 'Rooftop'
                                      ? Sparkles
                                      : Crown;

                                return (
                                  <button
                                    className={`zone-choice-card ${
                                      zone === zoneOption ? 'is-selected' : ''
                                    }`}
                                    type="button"
                                    key={zoneOption}
                                    aria-pressed={zone === zoneOption}
                                    onClick={() => changeZone(zoneOption)}
                                  >
                                    <ZoneIcon size={20} aria-hidden="true" />
                                    <span>{zoneOption}</span>
                                    {zone === zoneOption && (
                                      <CheckCircle2
                                        className="zone-choice-check"
                                        size={17}
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                            <FieldError error={errors.zone} id="zone-error" />
                          </fieldset>

                          <div className="booking-date-guests-grid">
                            <div>
                              <label
                                className="booking-label"
                                htmlFor="reservation-guests"
                              >
                                Number of guests
                              </label>
                              <div className="booking-select-wrap">
                                <UsersRound size={17} aria-hidden="true" />
                                <select
                                  className="booking-control booking-select"
                                  id="reservation-guests"
                                  value={guests}
                                  onChange={changeGuests}
                                  aria-invalid={Boolean(errors.guests)}
                                  aria-describedby={
                                    errors.guests ? 'guests-error' : undefined
                                  }
                                >
                                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                                    (count) => (
                                      <option key={count} value={count}>
                                        {count} {count === 1 ? 'guest' : 'guests'}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </div>
                              <FieldError error={errors.guests} id="guests-error" />
                            </div>

                            <div className="booking-date-wrap" ref={datePickerRef}>
                              <span className="booking-label" id="reservation-date-label">
                                Choose a date
                              </span>
                              <button
                                className="booking-date-button"
                                type="button"
                                ref={dateButtonRef}
                                aria-label={`Choose reservation date, selected ${formatBookingDate(date)}`}
                                aria-haspopup="dialog"
                                aria-expanded={isDatePickerOpen}
                                aria-controls="reservation-calendar-popover"
                                aria-invalid={Boolean(errors.date)}
                                aria-describedby={errors.date ? 'date-error' : undefined}
                                onClick={() => setIsDatePickerOpen((isOpen) => !isOpen)}
                              >
                                <Calendar size={17} aria-hidden="true" />
                                <span>{formatCompactBookingDate(date)}</span>
                              </button>
                              {isDatePickerOpen && (
                                <div
                                  className={`booking-calendar booking-calendar-popover ${
                                    datePickerPlacement === 'above' ? 'is-above' : ''
                                  }`}
                                  id="reservation-calendar-popover"
                                  role="dialog"
                                  aria-label="Choose reservation date"
                                >
                                  <DayPicker
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={(day) => {
                                      if (day) {
                                        changeDate(localDateToDateString(day));
                                      }
                                      setIsDatePickerOpen(false);
                                    }}
                                    disabled={{ before: dateStringToLocalDate(today) }}
                                    showOutsideDays
                                    fixedWeeks
                                    aria-label="Choose reservation date"
                                  />
                                </div>
                              )}
                              <FieldError error={errors.date} id="date-error" />
                            </div>
                          </div>
                        </>
                      )}

                      {currentStep === 2 && (
                        <>
                          <div className="wizard-step-heading">
                            <span className="booking-step">02</span>
                            <div>
                              <h3 id="booking-step-title-2">Choose your table</h3>
                              <p>
                                {zone} · {guests} {guests === 1 ? 'guest' : 'guests'} ·{' '}
                                {formatBookingDate(date)}
                              </p>
                            </div>
                          </div>

                          {availabilityQuery.isFetching && (
                            <p className="booking-message" role="status">
                              Checking the latest table availability…
                            </p>
                          )}
                          {availabilityQuery.isError && (
                            <div className="wizard-empty-state" role="alert">
                              <CalendarDays size={22} aria-hidden="true" />
                              <p>
                                {availabilityQuery.error?.response?.data?.message ||
                                  availabilityQuery.error?.message ||
                                  'Table availability could not be loaded.'}
                              </p>
                              <button
                                className="wizard-link-button"
                                type="button"
                                onClick={() => availabilityQuery.refetch()}
                              >
                                Try again
                              </button>
                            </div>
                          )}
                          {!availabilityQuery.isError &&
                            !availabilityQuery.isFetching &&
                            availability.tables.length === 0 && (
                              <div className="wizard-empty-state">
                                <Armchair size={24} aria-hidden="true" />
                                <p>
                                  No tables fit your party in this zone. Go back and
                                  adjust your selection.
                                </p>
                              </div>
                            )}
                          {availability.tables.length > 0 && (
                            <>
                              <div className="booking-table-layout">
                                <div
                                  className={`booking-floor-plan zone-${zone
                                    .toLowerCase()
                                    .replace(/\s+/g, '-')}`}
                                  aria-label={`${zone} table floor plan`}
                                >
                                  <div className="floor-plan-topline">
                                    <div>
                                      <span className="floor-plan-kicker">Your setting</span>
                                      <strong>{zone}</strong>
                                    </div>
                                    <span className="floor-plan-room-label">
                                      Sarab · Karachi
                                    </span>
                                  </div>
                                  <div className="floor-plan-aisle" aria-hidden="true">
                                    <span>Dining room</span>
                                  </div>
                                  <div className="floor-plan-tables">
                                    {availability.tables.map((table, index) => {
                                      const selected = selectedTableId === String(table._id);
                                      const booked = isTableFullyBooked(table);
                                      const status = selected
                                        ? 'Selected'
                                        : booked
                                          ? 'Booked'
                                          : 'Available';

                                      return (
                                        <motion.button
                                          className={`floor-plan-table ${
                                            selected
                                              ? 'is-selected'
                                              : booked
                                                ? 'is-booked'
                                                : 'is-available'
                                          }`}
                                          type="button"
                                          key={table._id}
                                          disabled={booked && !selected}
                                          aria-pressed={selected}
                                          aria-label={`${table.tableNumber}, ${table.capacity} seats, ${status}`}
                                          onClick={() => selectTable(table)}
                                          initial={{ opacity: 0, scale: 0.92 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          transition={{
                                            duration: 0.22,
                                            delay: Math.min(index * 0.035, 0.2),
                                          }}
                                        >
                                          <span className="floor-table-shape">
                                            <Armchair size={18} aria-hidden="true" />
                                            <strong>{table.tableNumber}</strong>
                                            <small>{table.capacity} seats</small>
                                          </span>
                                          <span className="floor-table-status">{status}</span>
                                        </motion.button>
                                      );
                                    })}
                                  </div>
                                  <div className="floor-plan-legend" aria-label="Table status">
                                    <span><i className="legend-dot is-available" />Available</span>
                                    <span><i className="legend-dot is-booked" />Booked</span>
                                    <span><i className="legend-dot is-selected" />Selected</span>
                                  </div>
                                </div>
                                <div className="booking-time-panel">
                                  <FieldError error={errors.tableId} id="table-error" />

                                  <fieldset className="booking-fieldset wizard-time-slots">
                                    <legend className="booking-label">
                                      Select a time · PKT
                                    </legend>
                                    {!selectedTableId && (
                                      <p className="booking-hint">
                                        Choose a table on the floor plan to see its time slots.
                                      </p>
                                    )}
                                    <div className="wizard-time-slot-grid">
                                      {availability.timeSlots.map((slot) => {
                                        const booked =
                                          selectedTableId &&
                                          isTableBookedForSlot(selectedTableId, slot);
                                        const selected = timeSlot === slot;

                                        return (
                                          <button
                                            className={`wizard-time-slot ${
                                              selected ? 'is-selected' : ''
                                            } ${booked ? 'is-booked' : ''}`}
                                            type="button"
                                            key={slot}
                                            disabled={!selectedTableId || Boolean(booked)}
                                            aria-pressed={selected}
                                            onClick={() => selectTimeSlot(slot)}
                                          >
                                            <span>{slot}</span>
                                            <small>{booked ? 'Booked' : 'Available'}</small>
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <FieldError error={errors.timeSlot} id="time-error" />
                                  </fieldset>
                                </div>
                              </div>
                            </>
                          )}
                        </>
                      )}

                      {currentStep === 3 && (
                        <>
                          <div className="wizard-step-heading">
                            <span className="booking-step">03</span>
                            <div>
                              <h3 id="booking-step-title-3">A little something, ready</h3>
                              <p>
                                Pre-order from the menu if you like. This step is optional.
                              </p>
                            </div>
                          </div>

                          {menuQuery.isPending && (
                            <p className="booking-message" role="status">
                              Preparing the menu…
                            </p>
                          )}
                          {menuQuery.isError && (
                            <div className="wizard-empty-state" role="alert">
                              <Sparkles size={22} aria-hidden="true" />
                              <p>
                                {menuQuery.error?.response?.data?.message ||
                                  'The menu could not be loaded. You can skip this step.'}
                              </p>
                              <button
                                className="wizard-link-button"
                                type="button"
                                onClick={() => menuQuery.refetch()}
                              >
                                Try again
                              </button>
                            </div>
                          )}
                          {!menuQuery.isPending &&
                            !menuQuery.isError &&
                            menuItems.length === 0 && (
                              <div className="wizard-empty-state">
                                <Sparkles size={22} aria-hidden="true" />
                                <p>No dishes are currently available to pre-order.</p>
                              </div>
                            )}
                          {!menuQuery.isPending &&
                            !menuQuery.isError &&
                            menuItems.length > 0 && (
                              <div className="wizard-preorder-list">
                                {menuItems.map((item) => {
                                  const quantity = preOrder[item._id] || 0;

                                  return (
                                    <article className="wizard-preorder-item" key={item._id}>
                                      <img
                                        src={item.image || `${import.meta.env.BASE_URL}img/menu/1.jpg`}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                      />
                                      <div className="wizard-preorder-info">
                                        <span>{item.category}</span>
                                        <strong>{item.name}</strong>
                                        <small>{formatPrice(item.price)}</small>
                                      </div>
                                      {quantity === 0 ? (
                                        <button
                                          className="wizard-add-button"
                                          type="button"
                                          onClick={() =>
                                            changePreOrderQuantity(item._id, 1)
                                          }
                                        >
                                          <Plus size={16} aria-hidden="true" />
                                          Add
                                        </button>
                                      ) : (
                                        <div
                                          className="wizard-quantity-control"
                                          aria-label={`Quantity of ${item.name}`}
                                        >
                                          <button
                                            type="button"
                                            aria-label={`Remove one ${item.name}`}
                                            onClick={() =>
                                              changePreOrderQuantity(item._id, -1)
                                            }
                                          >
                                            <Minus size={15} />
                                          </button>
                                          <span>{quantity}</span>
                                          <button
                                            type="button"
                                            aria-label={`Add one ${item.name}`}
                                            onClick={() =>
                                              changePreOrderQuantity(item._id, 1)
                                            }
                                          >
                                            <Plus size={15} />
                                          </button>
                                        </div>
                                      )}
                                    </article>
                                  );
                                })}
                              </div>
                            )}
                          <div className="wizard-preorder-total" aria-live="polite">
                            <span>Your pre-order total</span>
                            <strong>{formatPrice(preOrderTotal)}</strong>
                          </div>
                        </>
                      )}

                      {currentStep === 4 && (
                        <>
                          <div className="wizard-step-heading">
                            <span className="booking-step">04</span>
                            <div>
                              <h3 id="booking-step-title-4">Who shall we welcome?</h3>
                              <p>Your details help us make the evening feel personal.</p>
                            </div>
                          </div>

                          <div className="wizard-fields-grid">
                            <div className="wizard-field">
                              <label
                                className="booking-label"
                                htmlFor="reservation-name"
                              >
                                Full name <span aria-hidden="true">*</span>
                              </label>
                              <input
                                className="booking-control"
                                id="reservation-name"
                                type="text"
                                autoComplete="name"
                                placeholder="Your full name"
                                aria-invalid={Boolean(errors.customerName)}
                                aria-describedby={
                                  errors.customerName ? 'customer-name-error' : undefined
                                }
                                {...register('customerName')}
                              />
                              <FieldError
                                error={errors.customerName}
                                id="customer-name-error"
                              />
                            </div>
                            <div className="wizard-field">
                              <label
                                className="booking-label"
                                htmlFor="reservation-phone"
                              >
                                Phone number <span aria-hidden="true">*</span>
                              </label>
                              <input
                                className="booking-control"
                                id="reservation-phone"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                placeholder="+92 300 1234567"
                                aria-invalid={Boolean(errors.phone)}
                                aria-describedby={errors.phone ? 'phone-error' : undefined}
                                {...register('phone')}
                              />
                              <FieldError error={errors.phone} id="phone-error" />
                            </div>
                            <div className="wizard-field wizard-field-full">
                              <label
                                className="booking-label"
                                htmlFor="reservation-email"
                              >
                                Email address{' '}
                                <span className="optional-label">(optional)</span>
                              </label>
                              <input
                                className="booking-control"
                                id="reservation-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                aria-invalid={Boolean(errors.email)}
                                aria-describedby={errors.email ? 'email-error' : undefined}
                                {...register('email')}
                              />
                              <FieldError error={errors.email} id="email-error" />
                            </div>
                          </div>

                          <fieldset className="booking-fieldset wizard-requests">
                            <legend className="booking-label">
                              Anything special we can prepare?
                            </legend>
                            <div className="wizard-request-list">
                              {specialRequestOptions.map((request) => (
                                <label
                                  className={`wizard-request-option ${
                                    specialRequests.includes(request) ? 'is-checked' : ''
                                  }`}
                                  key={request}
                                >
                                  <input
                                    type="checkbox"
                                    checked={specialRequests.includes(request)}
                                    onChange={() => toggleSpecialRequest(request)}
                                  />
                                  <span className="wizard-request-check">
                                    {specialRequests.includes(request) && (
                                      <Check size={13} />
                                    )}
                                  </span>
                                  {request}
                                </label>
                              ))}
                            </div>
                          </fieldset>

                          <div className="wizard-field wizard-notes-field">
                            <label
                              className="booking-label"
                              htmlFor="reservation-notes"
                            >
                              Notes for our team{' '}
                              <span className="optional-label">(optional)</span>
                            </label>
                            <textarea
                              className="booking-control"
                              id="reservation-notes"
                              rows={4}
                              maxLength={500}
                              placeholder="Dietary needs or anything else we should know"
                              aria-invalid={Boolean(errors.notes)}
                              aria-describedby={errors.notes ? 'notes-error' : undefined}
                              {...register('notes')}
                            />
                            <div className="wizard-notes-meta">
                              <FieldError error={errors.notes} id="notes-error" />
                              <span>{notes.length}/500</span>
                            </div>
                          </div>
                        </>
                      )}

                      {currentStep === 5 && (
                        <>
                          <div className="wizard-step-heading">
                            <span className="booking-step">05</span>
                            <div>
                              <h3 id="booking-step-title-5">One last look</h3>
                              <p>Review your reservation before sending it to our team.</p>
                            </div>
                          </div>
                          <div className="confirmation-card">
                            <div className="confirmation-card-heading">
                              <CheckCircle2 size={22} aria-hidden="true" />
                              <div>
                                <strong>Your evening at Sarab</strong>
                                <span>Reservation times shown in Pakistan Standard Time</span>
                              </div>
                            </div>
                            <dl className="confirmation-details">
                              <div><dt>Date</dt><dd>{formatBookingDate(date)}</dd></div>
                              <div><dt>Time</dt><dd>{timeSlot}</dd></div>
                              <div><dt>Dining zone</dt><dd>{zone}</dd></div>
                              <div>
                                <dt>Table</dt>
                                <dd>{selectedTable?.tableNumber || 'Not selected'}</dd>
                              </div>
                              <div>
                                <dt>Guests</dt>
                                <dd>{guests} {guests === 1 ? 'guest' : 'guests'}</dd>
                              </div>
                              <div><dt>Name</dt><dd>{customerName}</dd></div>
                              <div><dt>Phone</dt><dd>{phone}</dd></div>
                              {email && <div><dt>Email</dt><dd>{email}</dd></div>}
                              {specialRequests.length > 0 && (
                                <div className="confirmation-detail-full">
                                  <dt>Special requests</dt>
                                  <dd>{specialRequests.join(' · ')}</dd>
                                </div>
                              )}
                              {notes && (
                                <div className="confirmation-detail-full">
                                  <dt>Notes</dt>
                                  <dd>{notes}</dd>
                                </div>
                              )}
                            </dl>
                            {selectedPreOrder.length > 0 && (
                              <div className="confirmation-preorder">
                                <strong>Pre-order</strong>
                                {selectedPreOrder.map((item) => (
                                  <div key={item._id}>
                                    <span>{item.name} × {item.qty}</span>
                                    <span>{formatPrice(item.price * item.qty)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            <div className="confirmation-total">
                              <span>Pre-order total</span>
                              <strong>{formatPrice(preOrderTotal)}</strong>
                            </div>
                          </div>
                        </>
                      )}
                    </motion.section>
                  </AnimatePresence>

                  <div className="wizard-navigation">
                    {currentStep > 1 ? (
                      <button
                        className="wizard-back-button"
                        type="button"
                        onClick={goToPreviousStep}
                      >
                        <ArrowLeft size={16} aria-hidden="true" />
                        Back
                      </button>
                    ) : (
                      <span />
                    )}

                    {currentStep < reservationSteps.length ? (
                      <button
                        className="wizard-next-button"
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          goToNextStep();
                        }}
                        disabled={currentStep === 1 && !availabilityEnabled}
                      >
                        {currentStep === 2
                          ? 'Continue to pre-order'
                          : currentStep === 3
                            ? 'Continue to details'
                            : currentStep === 4
                              ? 'Review reservation'
                              : 'Choose your table'}
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        className="wizard-next-button wizard-confirm-button"
                        type="submit"
                        disabled={reservationMutation.isPending}
                      >
                        {reservationMutation.isPending ? (
                          <>
                            <span className="wizard-spinner" aria-hidden="true" />
                            Sending request…
                          </>
                        ) : (
                          <>
                            Confirm reservation
                            <ArrowRight size={17} aria-hidden="true" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

export default ReservationSection;
