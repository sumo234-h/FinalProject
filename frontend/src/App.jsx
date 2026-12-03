
// ***   Full names: Jammes Kabbah, Najeeb Phillips, Dayon Turrentine
// ***    Course title: Database Systems
// ***   Submission date: December 3, 2026
// ***   Assignment: Final Project - CampusConnect
// ***   Purpose: React frontend for browsing events and managing registrations

   import { useEffect, useState } from 'react';
   import './App.css';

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

const validEmail = value =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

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

function formatDate(value) {
  const datePart = String(value).slice(0, 10);
  const [year, month, day] = datePart.split('-');

  if (!year || !month || !day) return datePart;

  return `${Number(month)}/${Number(day)}/${year}`;
}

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

// Reusable event information with icons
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
          {event.event_time}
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

function App() {
  // Events
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState('events');

  // New: category filtering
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

  // SELECT: Load events from MySQL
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

  async function refreshEvents() {
    const response = await fetch('/events');

    if (!response.ok) {
      throw new Error('Unable to refresh events.');
    }

    const data = await readJSON(response);
    setEvents(data);
    setError('');
  }

  // New: filter events without changing the backend
  const filteredEvents =
    selectedCategory === 'All Events'
      ? events
      : events.filter(
          event => event.category_name === selectedCategory
        );

  function openRegistration(event) {
    setSelectedEvent(event);
    setFirstName('');
    setLastName('');
    setEmail('');
    setFormError('');
    setSuccess('');
  }

  // INSERT: Register a student
  async function handleRegistration(e) {
    e.preventDefault();

    setFormError('');
    setSuccess('');

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setFormError('Please complete all fields.');
      return;
    }

    if (!validEmail(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);

    try {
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

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      setSuccess(data.message);
      setSelectedEvent(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // INNER JOIN: Find student registrations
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
        `/registrations?email=${encodeURIComponent(searchEmail.trim())}`
      );

      const data = await readJSON(response);

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load registrations.');
      }

      setMyRegistrations(data);
      setSearched(true);
    } catch (err) {
      setSearchError(err.message);
    } finally {
      setSearching(false);
    }
  }

  // DELETE: Cancel student registration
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

  // Open Edit Event form
  function openEditEvent(event) {
    setNewEvent(null);
    setAdminError('');
    setAdminSuccess('');

    setEditingEvent({
      event_id: event.event_id,
      event_name: event.event_name,
      event_date: String(event.event_date).slice(0, 10),
      event_time: String(event.event_time).slice(0, 5),
      description: event.description || '',
      location_id: Number(event.location_id),
      category_id: Number(event.category_id)
    });
  }

  // Open Add New Event form
  function openNewEvent() {
    setEditingEvent(null);
    setNewEvent(emptyEvent());
    setAdminError('');
    setAdminSuccess('');
  }

  // Update Add/Edit form fields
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

  // Client-side validation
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

  // INSERT or UPDATE: Save event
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

      setAdminSuccess(data.message);
      setEditingEvent(null);
      setNewEvent(null);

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

  // DELETE: Delete event from Admin Dashboard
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

      setEvents(previous =>
        previous.filter(
          item => item.event_id !== event.event_id
        )
      );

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

  const activeAdminEvent = editingEvent || newEvent;

  return (
    <div className="app">

      {/* NAVIGATION */}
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

      {/* HEADER */}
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

        {/* HOME PAGE */}
        {page === 'events' && (
          <>
            <h2 className="section-title">Upcoming Events</h2>

            {/* NEW: CATEGORY FILTER */}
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

            {loading && <p>Loading events...</p>}
            {error && <p className="error">{error}</p>}

            {success && (
              <p className="success-message" role="status">
                {success}
              </p>
            )}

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

            {/* STUDENT REGISTRATION FORM */}
            {selectedEvent && (
              <section className="registration-panel">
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

        {/* MY REGISTRATIONS */}
        {page === 'registrations' && (
          <section className="registration-panel">
            <h2>My Registrations</h2>

            <p>
              Enter your email to view registered campus events.
            </p>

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

            {searchError && (
              <p className="error" role="alert">
                {searchError}
              </p>
            )}

            {searchSuccess && (
              <p className="success-message" role="status">
                {searchSuccess}
              </p>
            )}

            {searched && myRegistrations.length === 0 && (
              <p>No registrations found for this email.</p>
            )}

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

                    <p>
                      <strong>Time:</strong>{' '}
                      {registration.event_time}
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

        {/* ADMIN DASHBOARD */}
        {page === 'admin' && (
          <section className="admin-dashboard">
            <h2 className="section-title">
              Admin Dashboard
            </h2>

            <p>
              Add, edit, or delete campus events.
            </p>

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

            {adminSuccess && (
              <p className="success-message" role="status">
                {adminSuccess}
              </p>
            )}

            {adminError && (
              <p className="error" role="alert">
                {adminError}
              </p>
            )}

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

            {/* ADD OR EDIT EVENT FORM */}
            {activeAdminEvent && (
              <section className="registration-panel">
                <h2>
                  {editingEvent
                    ? 'Edit Event'
                    : 'Add New Event'}
                </h2>

                <form onSubmit={handleSaveEvent} noValidate>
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

      <footer className="footer">
        © 2026 CampusConnect — Database Final Project
      </footer>
    </div>
  );
}

export default App;   
