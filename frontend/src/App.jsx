// *** Full names: Jammes Kabbah, Najeeb Phillips, Dayon Turrentine
// *** Course title: Database Systems
// *** Submission date: December 3, 2026
// *** Assignment: Final Project - CampusConnect
// *** Purpose: React frontend for browsing events and managing registrations

import { useEffect, useState } from 'react';
import './App.css';

// ============================================================
// DATABASE REFERENCE DATA
// Location and category IDs correspond to the MySQL database.
// ============================================================

// Locations stored in MySQL
const locations = [
  { id: 1, name: 'Student Center - 101' },
  { id: 2, name: 'Science Building - 205' },
  { id: 3, name: 'Library - Conference Room' },
  { id: 4, name: 'Athletic Center - Gym' },
  { id: 5, name: 'Business Building - Room 310' }
];

// Categories stored in MySQL
const categories = [
  { id: 1, name: 'Academic' },
  { id: 2, name: 'Sports' },
  { id: 3, name: 'Career' },
  { id: 4, name: 'Social' },
  { id: 5, name: 'Community Service' }
];

// ============================================================
// HELPER FUNCTIONS
// These functions handle validation, formatting, and responses.
// ============================================================

// Validate the format of an email address.
const validEmail = value =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// Create an empty object for the Add New Event form.
function emptyEvent() {
  return {
    event_name: '',
    event_date: '',
    event_time: '',
    description: '',
    location_id: 1,
    category_id: 1
  };
}

// Convert MySQL dates into a readable month/day/year format.
function formatDate(value) {
  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-');

  if (!year || !month || !day) return datePart;

  return `${Number(month)}/${Number(day)}/${year}`;
}

// Convert MySQL 24-hour time into a readable 12-hour format.
// Example: 14:00:00 becomes 2:00 PM.
// This only changes the displayed time, not the database value.
function formatTime(value) {
  if (!value) return 'Not specified';

  const time = String(value).trim();

  const match = time.match(
    /^(\d{1,2}):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/
  );

  if (!match) return time;

  const hour = Number(match[1]);
  const minutes = match[2];

  if (hour < 0 || hour > 23) return time;

  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;

  return `${displayHour}:${minutes} ${period}`;
}

// Read and validate JSON responses from the Node.js server.
async function readJSON(response) {
  const text = await response.text();

  if (!text) {
    throw new Error('The server returned an empty response.');
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}

// ============================================================
// REUSABLE REACT COMPONENTS
// Shared components reduce repeated interface code.
// ============================================================

// Display event information on the Home and Admin pages.
function EventDetails({ event }) {
  const locationText = [
    event.building_name,
    event.room_number
  ].filter(Boolean).join(' - ');

  return (
    <div className="event-details">

      <p className="event-detail">
        <span className="detail-icon" aria-hidden="true">
          📅
        </span>
        <span>
          <strong>Date:</strong>{' '}
          {formatDate(event.event_date)}
        </span>
      </p>

      <p className="event-detail">
        <span className="detail-icon" aria-hidden="true">
          🕒
        </span>
        <span>
          <strong>Time:</strong>{' '}
          {formatTime(event.event_time)}
        </span>
      </p>

      <p className="event-detail">
        <span className="detail-icon" aria-hidden="true">
          📍
        </span>
        <span>
          <strong>Location:</strong>{' '}
          {locationText || 'Not specified'}
        </span>
      </p>

      <p className="event-detail">
        <span className="detail-icon" aria-hidden="true">
          🏷️
        </span>
        <span>
          <strong>Category:</strong>{' '}
          {event.category_name || 'Other'}
        </span>
      </p>

    </div>
  );
}

// Floating notifications remain visible while scrolling.
// Success messages disappear automatically after six seconds.
// Error messages remain visible until manually dismissed.
function StatusToast({ message, onDismiss, isError = false }) {
  useEffect(() => {
    if (isError) return;

    const timer = window.setTimeout(() => {
      onDismiss('');
    }, 6000);

    return () => window.clearTimeout(timer);
  }, [message, onDismiss, isError]);

  return (
    <div
      className={`status-toast ${
        isError ? 'error' : 'success-message'
      }`}
    >
      <span role={isError ? 'alert' : 'status'}>
        {message}
      </span>

      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss('')}
      >
        ×
      </button>
    </div>
  );
}

// ============================================================
// MAIN APPLICATION
// Manages navigation, events, registrations, and administration.
// ============================================================

function App() {

  // ----------------------------------------------------------
  // APPLICATION STATE
  // React state updates the interface when application data changes.
  // ----------------------------------------------------------

  // Events and navigation
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState('events');

  // Category filtering
  const [selectedCategory, setSelectedCategory] =
    useState('All Events');

  // Student registration
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // My Registrations
  const [searchEmail, setSearchEmail] = useState('');
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [searchSuccess, setSearchSuccess] = useState('');
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [cancelingId, setCancelingId] = useState(null);

  // Admin Dashboard
  const [editingEvent, setEditingEvent] = useState(null);
  const [newEvent, setNewEvent] = useState(null);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);
  const [deletingEventId, setDeletingEventId] = useState(null);

  // Automatic form scrolling
  const [scrollRequest, setScrollRequest] = useState(null);

  // ----------------------------------------------------------
  // AUTOMATIC FORM NAVIGATION
  // Scroll to registration, add event, and edit event forms.
  // ----------------------------------------------------------

  function requestFormScroll(id) {
    setScrollRequest({ id });
  }

  // Scroll after React renders the requested form.
  // Account for the height of the sticky navigation bar.
  useEffect(() => {
    if (!scrollRequest) return;

    const frame = window.requestAnimationFrame(() => {
      const panel = document.getElementById(scrollRequest.id);

      if (!panel) return;

      const navbar = document.querySelector('.navbar');

      const offset =
        (navbar?.getBoundingClientRect().height || 0) + 20;

      const top =
        panel.getBoundingClientRect().top +
        window.scrollY -
        offset;

      window.scrollTo({
        top: Math.max(0, top),
        behavior: window.matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches
          ? 'instant'
          : 'smooth'
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [scrollRequest]);

  // ----------------------------------------------------------
  // DATABASE READ OPERATIONS
  // SQL concepts: SELECT and JOIN
  // The Express backend retrieves event information from MySQL.
  // ----------------------------------------------------------

  // Load events when the application first starts.
  useEffect(() => {
    const controller = new AbortController();

    async function fetchEvents() {
      try {
        const response = await fetch('/events', {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error('Unable to load events.');
        }

        const data = await readJSON(response);

        if (!controller.signal.aborted) {
          setEvents(data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchEvents();

    return () => controller.abort();
  }, []);

  // Reload event data after an event is added or updated.
  async function refreshEvents() {
    const response = await fetch('/events');

    if (!response.ok) {
      throw new Error('Unable to refresh events.');
    }

    const data = await readJSON(response);
    setEvents(data);
    setError('');
  }

  // Filter events by category without changing the database.
  const filteredEvents =
    selectedCategory === 'All Events'
      ? events
      : events.filter(
          event => event.category_name === selectedCategory
        );

  // ----------------------------------------------------------
  // STUDENT REGISTRATION
  // SQL concept: INSERT INTO
  // Allows students to register for campus events.
  // ----------------------------------------------------------

  // Open the registration form and automatically scroll to it.
  function openRegistration(event) {
    requestFormScroll('student-registration-form');

    setSelectedEvent(event);
    setFirstName('');
    setLastName('');
    setEmail('');
    setFormError('');
    setSuccess('');
  }

  // Validate student information and submit a registration.
  async function handleRegistration(e) {
    e.preventDefault();

    setFormError('');
    setSuccess('');

    // Reject incomplete registration forms.
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setFormError('Please complete all fields.');
      return;
    }

    // Reject incorrectly formatted email addresses.
    if (!validEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);

    try {
      // Send registration information to the Express backend.
      const response = await fetch('/registrations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          event_id: selectedEvent.event_id
        })
      });

      const data = await readJSON(response);

      // Display errors returned by the server, including duplicates.
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      // Display confirmation and close the registration form.
      setSuccess(data.message);
      setSelectedEvent(null);

    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // ----------------------------------------------------------
  // REGISTRATION LOOKUP
  // SQL concepts: SELECT and INNER JOIN
  // Retrieve a student's registrations using their email address.
  // ----------------------------------------------------------

  async function handleSearch(e) {
    e.preventDefault();

    setSearchError('');
    setSearchSuccess('');
    setMyRegistrations([]);
    setSearched(false);

    if (!validEmail(searchEmail)) {
      setSearchError('Please enter a valid email address.');
      return;
    }

    setSearching(true);

    try {
      const response = await fetch(
        `/registrations?email=${encodeURIComponent(
          searchEmail.trim()
        )}`
      );

      const data = await readJSON(response);

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to load registrations.'
        );
      }

      setMyRegistrations(data);
      setSearched(true);

    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  }

  // ----------------------------------------------------------
  // CANCEL REGISTRATION
  // SQL concept: DELETE
  // Removes a student's registration after confirmation.
  // ----------------------------------------------------------

  async function handleCancel(registration) {
    if (
      !window.confirm(
        `Cancel your registration for ${registration.event_name}?`
      )
    ) {
      return;
    }

    setCancelingId(registration.registration_id);
    setSearchError('');
    setSearchSuccess('');

    try {
      const response = await fetch(
        `/registrations/${registration.registration_id}`,
        { method: 'DELETE' }
      );

      const data = await readJSON(response);

      if (!response.ok) {
        throw new Error(data.message || 'Cancellation failed.');
      }

      // Remove the canceled registration from the displayed results.
      setMyRegistrations(previous =>
        previous.filter(
          item => item.registration_id !== registration.registration_id
        )
      );

      setSearchSuccess(data.message);

    } catch (err) {
      setSearchError(err.message);
    } finally {
      setCancelingId(null);
    }
  }

  // ----------------------------------------------------------
  // ADMIN DASHBOARD FORM MANAGEMENT
  // Prepare event information for creation and editing.
  // ----------------------------------------------------------

  // Open Edit Event form with the existing event information.
  function openEditEvent(event) {
    requestFormScroll('admin-event-form');

    setNewEvent(null);
    setAdminError('');
    setAdminSuccess('');

    setEditingEvent({
      event_id: event.event_id,
      event_name: event.event_name,
      event_date: String(event.event_date).slice(0, 10),

      // Keep the time input in HH:MM format.
      // AM/PM formatting is only used for displayed event details.
      event_time: String(event.event_time).slice(0, 5),

      description: event.description || '',
      location_id: Number(event.location_id),
      category_id: Number(event.category_id)
    });
  }

  // Open an empty Add New Event form.
  function openNewEvent() {
    requestFormScroll('admin-event-form');

    setEditingEvent(null);
    setNewEvent(emptyEvent());
    setAdminError('');
    setAdminSuccess('');
  }

  // Update the appropriate form when an administrator enters data.
  function updateAdminField(field, value) {
    if (editingEvent) {
      setEditingEvent(previous => ({
        ...previous,
        [field]: value
      }));
    } else {
      setNewEvent(previous => ({
        ...previous,
        [field]: value
      }));
    }
  }

  // ----------------------------------------------------------
  // CLIENT-SIDE EVENT VALIDATION
  // Reject incomplete or excessively long event information.
  // ----------------------------------------------------------

  function validateEvent(event) {
    if (
      !event.event_name.trim() ||
      !event.event_date ||
      !event.event_time ||
      !event.location_id ||
      !event.category_id
    ) {
      return 'Please complete all required event fields.';
    }

    if (event.event_name.trim().length > 100) {
      return 'Event name is too long.';
    }

    if (event.description.length > 5000) {
      return 'Event description is too long.';
    }

    return '';
  }

  // ----------------------------------------------------------
  // ADD AND UPDATE EVENTS
  // SQL concepts: INSERT INTO and UPDATE
  // POST creates an event; PUT modifies an existing event.
  // ----------------------------------------------------------

  async function handleSaveEvent(e) {
    e.preventDefault();

    setAdminError('');
    setAdminSuccess('');

    const isEditing = Boolean(editingEvent);
    const event = isEditing ? editingEvent : newEvent;

    const validationError = validateEvent(event);

    if (validationError) {
      setAdminError(validationError);
      return;
    }

    setSavingEvent(true);

    try {
      // Select the appropriate API endpoint and HTTP method.
      const url = isEditing
        ? `/events/${editingEvent.event_id}`
        : '/events';

      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          event_name: event.event_name.trim(),
          event_date: event.event_date,
          event_time: event.event_time,
          description: event.description,
          location_id: Number(event.location_id),
          category_id: Number(event.category_id)
        })
      });

      const data = await readJSON(response);

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save event.');
      }

      // Show confirmation and close the form after saving.
      setAdminSuccess(data.message);
      setEditingEvent(null);
      setNewEvent(null);

      // Refresh the displayed events using the database.
      try {
        await refreshEvents();
      } catch (refreshError) {
        setAdminError(refreshError.message);
      }

    } catch (err) {
      setAdminError(err.message);
    } finally {
      setSavingEvent(false);
    }
  }

  // ----------------------------------------------------------
  // DELETE EVENTS
  // SQL concept: DELETE
  // The backend prevents deletion of events with registrations.
  // ----------------------------------------------------------

  async function handleDeleteEvent(event) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${event.event_name}"?\n\n` +
      'This action cannot be undone. Events with registered students cannot be deleted.'
    );

    if (!confirmed) return;

    setAdminError('');
    setAdminSuccess('');
    setDeletingEventId(event.event_id);

    try {
      const response = await fetch(
        `/events/${event.event_id}`,
        { method: 'DELETE' }
      );

      const data = await readJSON(response);

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete event.');
      }

      // Remove the deleted event from the displayed event list.
      setEvents(previous =>
        previous.filter(
          item => item.event_id !== event.event_id
        )
      );

      // Close any form associated with the deleted event.
      if (editingEvent?.event_id === event.event_id) {
        setEditingEvent(null);
      }

      if (selectedEvent?.event_id === event.event_id) {
        setSelectedEvent(null);
      }

      setAdminSuccess(data.message);

    } catch (err) {
      setAdminError(err.message);
    } finally {
      setDeletingEventId(null);
    }
  }

  // Determine whether the Add or Edit Event form is active.
  const activeAdminEvent = editingEvent || newEvent;

  // ==========================================================
  // APPLICATION USER INTERFACE
  // React JSX renders the navigation, forms, and event cards.
  // ==========================================================

  return (
    <div className="app">

      {/* ====================================================
          NAVIGATION BAR
          Provides access to the three main application pages.
          ==================================================== */}

      <nav className="navbar">
        <div className="nav-content">
          <h2>CampusConnect</h2>

          <div className="nav-actions">

            <button
              type="button"
              onClick={() => setPage('events')}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => setPage('registrations')}
            >
              My Registrations
            </button>

            <button
              type="button"
              onClick={() => setPage('admin')}
            >
              Admin Dashboard
            </button>

          </div>
        </div>
      </nav>

      {/* FLOATING SUCCESS AND ERROR NOTIFICATIONS */}

      <div className="toast-stack">

        {page === 'events' && success && (
          <StatusToast
            message={success}
            onDismiss={setSuccess}
          />
        )}

        {page === 'registrations' && searchSuccess && (
          <StatusToast
            message={searchSuccess}
            onDismiss={setSearchSuccess}
          />
        )}

        {page === 'registrations' && searchError && (
          <StatusToast
            message={searchError}
            onDismiss={setSearchError}
            isError
          />
        )}

        {page === 'admin' && adminSuccess && (
          <StatusToast
            message={adminSuccess}
            onDismiss={setAdminSuccess}
          />
        )}

        {page === 'admin' && adminError && (
          <StatusToast
            message={adminError}
            onDismiss={setAdminError}
            isError
          />
        )}

      </div>

      {/* PAGE HEADER: Content changes based on the active page. */}

      <header className="hero">

        <h1>
          {page === 'admin'
            ? 'Campus Event Management'
            : page === 'registrations'
              ? 'My Campus Registrations'
              : 'Discover Campus Events'}
        </h1>

        <p>
          {page === 'admin'
            ? 'Add, edit, and delete campus events.'
            : page === 'registrations'
              ? 'See and manage your upcoming campus activities.'
              : 'Connect with students, explore activities, and find your next campus experience.'}
        </p>

      </header>

      <main className="main-content">

        {/* ==================================================
            HOME PAGE
            Displays campus events and category filters.
            ================================================== */}

        {page === 'events' && (
          <>
            <h2 className="section-title">
              Upcoming Events
            </h2>

            {/* CATEGORY FILTER BUTTONS */}

            <div
              className="category-filters"
              role="group"
              aria-label="Filter events by category"
            >
              {['All Events', ...categories.map(c => c.name)].map(
                category => (
                  <button
                    key={category}
                    type="button"
                    className={
                      'category-button' +
                      (selectedCategory === category
                        ? ' active'
                        : '')
                    }
                    aria-pressed={selectedCategory === category}
                    onClick={() => {
                      setSelectedCategory(category);
                      setSelectedEvent(null);
                      setFormError('');
                    }}
                  >
                    {category}
                  </button>
                )
              )}
            </div>

            {/* Loading and database error messages */}

            {loading && <p>Loading events...</p>}
            {error && <p className="error">{error}</p>}

            {!loading && !error && filteredEvents.length === 0 && (
              <p className="empty-events">
                {selectedCategory === 'All Events'
                  ? 'No upcoming events available.'
                  : `No events found in ${selectedCategory}.`}
              </p>
            )}

            {/* RESPONSIVE EVENT CARDS */}

            <div className="events-grid">

              {!loading && !error && filteredEvents.map(event => (
                <article
                  className="event-card"
                  key={event.event_id}
                >
                  <div className="event-header">
                    {event.category_name || 'Campus Event'}
                  </div>

                  <div className="event-content">

                    <h3>{event.event_name}</h3>

                    <p className="event-description">
                      {event.description}
                    </p>

                    <EventDetails event={event} />

                    <button
                      type="button"
                      className="register-button"
                      onClick={() => openRegistration(event)}
                    >
                      Register Now
                    </button>

                  </div>
                </article>
              ))}

            </div>

            {/* ==============================================
                STUDENT REGISTRATION FORM
                Appears after a student selects an event.
                ============================================== */}

            {selectedEvent && (
              <section
                id="student-registration-form"
                className="registration-panel"
              >
                <h2>
                  Register for {selectedEvent.event_name}
                </h2>

                <form onSubmit={handleRegistration} noValidate>

                  <label htmlFor="first-name">
                    First Name
                  </label>

                  <input
                    id="first-name"
                    value={firstName}
                    onChange={e => setFirstName(e.target.value)}
                    maxLength={50}
                    required
                  />

                  <label htmlFor="last-name">
                    Last Name
                  </label>

                  <input
                    id="last-name"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    maxLength={50}
                    required
                  />

                  <label htmlFor="email">
                    Email Address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    maxLength={100}
                    required
                  />

                  {/* Display validation errors inside the form. */}

                  {formError && (
                    <p className="error" role="alert">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting
                      ? 'Registering...'
                      : 'Submit Registration'}
                  </button>

                  <button
                    type="button"
                    className="cancel-button"
                    disabled={submitting}
                    onClick={() => setSelectedEvent(null)}
                  >
                    Close Form
                  </button>

                </form>
              </section>
            )}
          </>
        )}

        {/* ==================================================
            MY REGISTRATIONS PAGE
            Allows students to view and cancel registrations.
            ================================================== */}

        {page === 'registrations' && (
          <section className="registration-panel">

            <h2>My Registrations</h2>

            <p>
              Enter your email to view registered campus events.
            </p>

            {/* REGISTRATION SEARCH FORM */}

            <form onSubmit={handleSearch} noValidate>

              <label htmlFor="search-email">
                Email Address
              </label>

              <input
                id="search-email"
                type="email"
                placeholder="student@example.com"
                value={searchEmail}
                onChange={e => setSearchEmail(e.target.value)}
                required
              />

              <button
                type="submit"
                disabled={searching}
              >
                {searching
                  ? 'Searching...'
                  : 'Find My Registrations'}
              </button>

            </form>

            {/* Display a message when no registrations are found. */}

            {searched && myRegistrations.length === 0 && (
              <p>No registrations found for this email.</p>
            )}

            {/* DISPLAY STUDENT REGISTRATIONS */}

            {searched && myRegistrations.length > 0 && (
              <div>

                <h3>Your Registered Events</h3>

                {myRegistrations.map(registration => (
                  <article
                    className="registered-event"
                    key={registration.registration_id}
                  >

                    <h3>{registration.event_name}</h3>

                    <p>
                      <strong>Student:</strong>{' '}
                      {registration.first_name}{' '}
                      {registration.last_name}
                    </p>

                    <p>
                      <strong>Date:</strong>{' '}
                      {formatDate(registration.event_date)}
                    </p>

                    {/* Display registration times in AM/PM format. */}

                    <p>
                      <strong>Time:</strong>{' '}
                      {formatTime(registration.event_time)}
                    </p>

                    <p>
                      <strong>Status:</strong> Registered
                    </p>

                    <button
                      type="button"
                      className="cancel-button"
                      disabled={
                        cancelingId === registration.registration_id
                      }
                      onClick={() => handleCancel(registration)}
                    >
                      {cancelingId === registration.registration_id
                        ? 'Canceling...'
                        : 'Cancel Registration'}
                    </button>

                  </article>
                ))}

              </div>
            )}

          </section>
        )}

        {/* ==================================================
            ADMIN DASHBOARD
            Provides event creation, editing, and deletion.
            ================================================== */}

        {page === 'admin' && (
          <section className="admin-dashboard">

            <h2 className="section-title">
              Admin Dashboard
            </h2>

            <p>
              Add, edit, or delete campus events.
            </p>

            {/* ADD EVENT BUTTON */}

            <div className="admin-add-action">
              <button
                type="button"
                onClick={openNewEvent}
              >
                + Add New Event
              </button>
            </div>

            {loading && <p>Loading events...</p>}
            {error && <p className="error">{error}</p>}

            {/* ADMIN EVENT MANAGEMENT CARDS */}

            <div className="events-grid">

              {events.map(event => (
                <article
                  className="event-card"
                  key={event.event_id}
                >

                  <div className="event-header">
                    Manage Event
                  </div>

                  <div className="event-content">

                    <h3>{event.event_name}</h3>

                    <EventDetails event={event} />

                    <button
                      type="button"
                      disabled={deletingEventId !== null}
                      onClick={() => openEditEvent(event)}
                    >
                      Edit Event
                    </button>

                    <button
                      type="button"
                      className="cancel-button"
                      disabled={deletingEventId !== null}
                      onClick={() => handleDeleteEvent(event)}
                    >
                      {deletingEventId === event.event_id
                        ? 'Deleting...'
                        : 'Delete Event'}
                    </button>

                  </div>
                </article>
              ))}

            </div>

            {/* ==============================================
                ADD OR EDIT EVENT FORM
                One reusable form handles both operations.
                ============================================== */}

            {activeAdminEvent && (
              <section
                id="admin-event-form"
                className="registration-panel"
              >

                <h2>
                  {editingEvent
                    ? 'Edit Event'
                    : 'Add New Event'}
                </h2>

                <form onSubmit={handleSaveEvent} noValidate>

                  {/* EVENT NAME */}

                  <label htmlFor="event-name">
                    Event Name
                  </label>

                  <input
                    id="event-name"
                    value={activeAdminEvent.event_name}
                    onChange={e =>
                      updateAdminField('event_name', e.target.value)
                    }
                    maxLength={100}
                    required
                  />

                  {/* EVENT DATE */}

                  <label htmlFor="event-date">
                    Event Date
                  </label>

                  <input
                    id="event-date"
                    type="date"
                    value={activeAdminEvent.event_date}
                    onChange={e =>
                      updateAdminField('event_date', e.target.value)
                    }
                    required
                  />

                  {/* EVENT TIME
                      Keep the browser's native time input.
                      MySQL receives the original 24-hour value.
                  */}

                  <label htmlFor="event-time">
                    Event Time
                  </label>

                  <input
                    id="event-time"
                    type="time"
                    value={activeAdminEvent.event_time}
                    onChange={e =>
                      updateAdminField('event_time', e.target.value)
                    }
                    required
                  />

                  {/* EVENT DESCRIPTION */}

                  <label htmlFor="event-description">
                    Description
                  </label>

                  <textarea
                    id="event-description"
                    rows={4}
                    maxLength={5000}
                    value={activeAdminEvent.description}
                    onChange={e =>
                      updateAdminField('description', e.target.value)
                    }
                  />

                  {/* EVENT LOCATION
                      The location ID references the locations table.
                  */}

                  <label htmlFor="event-location">
                    Location
                  </label>

                  <select
                    id="event-location"
                    value={activeAdminEvent.location_id}
                    onChange={e =>
                      updateAdminField(
                        'location_id',
                        Number(e.target.value)
                      )
                    }
                  >
                    {locations.map(location => (
                      <option
                        key={location.id}
                        value={location.id}
                      >
                        {location.name}
                      </option>
                    ))}
                  </select>

                  {/* EVENT CATEGORY
                      The category ID references the categories table.
                  */}

                  <label htmlFor="event-category">
                    Category
                  </label>

                  <select
                    id="event-category"
                    value={activeAdminEvent.category_id}
                    onChange={e =>
                      updateAdminField(
                        'category_id',
                        Number(e.target.value)
                      )
                    }
                  >
                    {categories.map(category => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {/* SAVE EVENT BUTTON */}

                  <button
                    type="submit"
                    disabled={savingEvent}
                  >
                    {savingEvent
                      ? 'Saving...'
                      : editingEvent
                        ? 'Save Changes'
                        : 'Save New Event'}
                  </button>

                  {/* CANCEL FORM BUTTON */}

                  <button
                    type="button"
                    className="cancel-button"
                    disabled={savingEvent}
                    onClick={() => {
                      setEditingEvent(null);
                      setNewEvent(null);
                      setAdminError('');
                    }}
                  >
                    Cancel
                  </button>

                </form>
              </section>
            )}

          </section>
        )}

      </main>

      {/* ====================================================
          APPLICATION FOOTER
          ==================================================== */}

      <footer className="footer">
        © 2026 CampusConnect — Database Final Project
      </footer>

    </div>
  );
}

// Export the main application component.
export default App;