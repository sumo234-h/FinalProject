 
// *** Full names: Jammes Kabbah, Najeeb Phillips, Dayon Turrentine
// *** Course title: Database Management Systems
// *** Submission date: December 3, 2026
// *** Assignment: Final Project - CampusConnect
// *** Purpose: Backend API for student event registration and management

require('dotenv').config();

const express = require('express');
const db = require('./db');

const app = express();
const PORT = 3000;

// Process JSON requests
app.use(express.json());

// Test MySQL connection
db.query('SELECT 1')
  .then(() => {
    console.log('MySQL Database Connected Successfully!');
  })
  .catch(error => {
    console.error('MySQL Connection Failed:', error.message);
  });

// HOME
app.get('/', (req, res) => {
  res.send('CampusConnect Backend is Running!');
});

// SELECT + INNER JOIN: Retrieve all events
// Include location and category information
app.get('/events', async (req, res) => {
  try {
    const [events] = await db.query(`
      SELECT
        e.event_id,
        e.event_name,
        e.event_date,
        e.event_time,
        e.description,
        e.location_id,
        e.category_id,
        l.building_name,
        l.room_number,
        c.category_name
      FROM events e
      INNER JOIN locations l
        ON e.location_id = l.location_id
      INNER JOIN categories c
        ON e.category_id = c.category_id
      ORDER BY e.event_date, e.event_time
    `);

    res.json(events);
  } catch (error) {
    console.error('Error loading events:', error.message);

    res.status(500).json({
      message: 'Unable to load events.'
    });
  }
});

// INSERT: Register a student
app.post('/registrations', async (req, res) => {
  const { first_name, last_name, email, event_id } = req.body || {};

  if (
    typeof first_name !== 'string' ||
    typeof last_name !== 'string' ||
    typeof email !== 'string' ||
    !first_name.trim() ||
    !last_name.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({
      message: 'Enter a valid first name, last name, and email.'
    });
  }

  const eventId = Number(event_id);
  const firstName = first_name.trim();
  const lastName = last_name.trim();
  const studentEmail = email.trim().toLowerCase();

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({
      message: 'Invalid event ID.'
    });
  }

  if (
    firstName.length > 50 ||
    lastName.length > 50 ||
    studentEmail.length > 100
  ) {
    return res.status(400).json({
      message: 'One or more fields are too long.'
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [events] = await connection.execute(
      'SELECT event_id FROM events WHERE event_id = ?',
      [eventId]
    );

    if (events.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Event not found.'
      });
    }

    await connection.execute(
      `INSERT INTO students (first_name, last_name, email)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE student_id = LAST_INSERT_ID(student_id)`,
      [firstName, lastName, studentEmail]
    );

    const [students] = await connection.execute(
      'SELECT student_id FROM students WHERE email = ?',
      [studentEmail]
    );

    await connection.execute(
      `INSERT INTO registrations (student_id, event_id)
       VALUES (?, ?)`,
      [students[0].student_id, eventId]
    );

    await connection.commit();

    res.status(201).json({
      message: 'Registration successful!'
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'You are already registered for this event.'
      });
    }

    console.error('Registration error:', error.message);

    res.status(500).json({
      message: 'Registration failed.'
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// INNER JOIN: View student registrations
// Classroom demonstration with fictional data
app.get('/registrations', async (req, res) => {
  const email = req.query.email;

  if (
    typeof email !== 'string' ||
    email.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({
      message: 'Please provide a valid email address.'
    });
  }

  try {
    const [registrations] = await db.execute(
      `SELECT
         r.registration_id,
         s.first_name,
         s.last_name,
         s.email,
         e.event_id,
         e.event_name,
         e.event_date,
         e.event_time,
         e.description,
         r.registration_date
       FROM registrations r
       INNER JOIN students s
         ON r.student_id = s.student_id
       INNER JOIN events e
         ON r.event_id = e.event_id
       WHERE s.email = ?
       ORDER BY e.event_date, e.event_time`,
      [email.trim().toLowerCase()]
    );

    res.json(registrations);
  } catch (error) {
    console.error('Error loading registrations:', error.message);

    res.status(500).json({
      message: 'Unable to load registrations.'
    });
  }
});

// DELETE: Cancel a student registration
app.delete('/registrations/:id', async (req, res) => {
  const registrationId = Number(req.params.id);

  if (
    !Number.isSafeInteger(registrationId) ||
    registrationId <= 0
  ) {
    return res.status(400).json({
      message: 'Invalid registration ID.'
    });
  }

  try {
    const [result] = await db.execute(
      'DELETE FROM registrations WHERE registration_id = ?',
      [registrationId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Registration not found.'
      });
    }

    res.json({
      message: 'Registration canceled successfully!'
    });
  } catch (error) {
    console.error('Cancellation error:', error.message);

    res.status(500).json({
      message: 'Unable to cancel registration.'
    });
  }
});

// Validate information for adding and editing events
function validateEvent(data) {
  const {
    event_name,
    event_date,
    event_time,
    description,
    location_id,
    category_id
  } = data || {};

  const dateIsValid =
    typeof event_date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(event_date) &&
    Number.isFinite(Date.parse(event_date + 'T00:00:00Z')) &&
    new Date(event_date + 'T00:00:00Z')
      .toISOString().slice(0, 10) === event_date;

  if (
    typeof event_name !== 'string' ||
    !event_name.trim() ||
    event_name.trim().length > 100 ||
    !dateIsValid ||
    typeof event_time !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(event_time) ||
    (description != null && typeof description !== 'string') ||
    (typeof description === 'string' && description.length > 5000) ||
    !Number.isSafeInteger(Number(location_id)) ||
    Number(location_id) <= 0 ||
    !Number.isSafeInteger(Number(category_id)) ||
    Number(category_id) <= 0
  ) {
    return {
      error: 'Please enter valid event information.'
    };
  }

  return {
    values: {
      event_name: event_name.trim(),
      event_date,
      event_time: event_time.length === 5
        ? event_time + ':00'
        : event_time,
      description: description || null,
      location_id: Number(location_id),
      category_id: Number(category_id)
    }
  };
}

// Verify foreign keys
async function checkEventReferences(event) {
  const [locations] = await db.execute(
    'SELECT location_id FROM locations WHERE location_id = ?',
    [event.location_id]
  );

  const [categories] = await db.execute(
    'SELECT category_id FROM categories WHERE category_id = ?',
    [event.category_id]
  );

  return locations.length > 0 && categories.length > 0;
}

// INSERT: Add a new event
app.post('/events', async (req, res) => {
  const validation = validateEvent(req.body);

  if (validation.error) {
    return res.status(400).json({
      message: validation.error
    });
  }

  const event = validation.values;

  try {
    if (!(await checkEventReferences(event))) {
      return res.status(400).json({
        message: 'Location or category does not exist.'
      });
    }

    const [result] = await db.execute(
      `INSERT INTO events
       (event_name, event_date, event_time,
        description, location_id, category_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        event.event_name,
        event.event_date,
        event.event_time,
        event.description,
        event.location_id,
        event.category_id
      ]
    );

    res.status(201).json({
      message: 'New event added successfully!',
      event_id: result.insertId
    });
  } catch (error) {
    console.error('Add event error:', error.message);

    res.status(500).json({
      message: 'Unable to add event.'
    });
  }
});

// UPDATE: Edit an existing event
app.put('/events/:id', async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({
      message: 'Invalid event ID.'
    });
  }

  const validation = validateEvent(req.body);

  if (validation.error) {
    return res.status(400).json({
      message: validation.error
    });
  }

  const event = validation.values;

  try {
    if (!(await checkEventReferences(event))) {
      return res.status(400).json({
        message: 'Location or category does not exist.'
      });
    }

    const [result] = await db.execute(
      `UPDATE events
       SET event_name = ?,
           event_date = ?,
           event_time = ?,
           description = ?,
           location_id = ?,
           category_id = ?
       WHERE event_id = ?`,
      [
        event.event_name,
        event.event_date,
        event.event_time,
        event.description,
        event.location_id,
        event.category_id,
        eventId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'Event not found.'
      });
    }

    res.json({
      message: 'Event updated successfully!'
    });
  } catch (error) {
    console.error('Update event error:', error.message);

    res.status(500).json({
      message: 'Unable to update event.'
    });
  }
});

// DELETE an event
// Prevent deletion when students are registered.
// Local classroom demonstration only.
app.delete('/events/:id', async (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    return res.status(400).json({
      message: 'Invalid event ID.'
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock the event while we check its registrations.
    const [events] = await connection.execute(
      'SELECT event_id FROM events WHERE event_id = ? FOR UPDATE',
      [eventId]
    );

    if (events.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Event not found.'
      });
    }

    // Check whether students have registered.
    const [registrations] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM registrations
       WHERE event_id = ?`,
      [eventId]
    );

    if (registrations[0].total > 0) {
      await connection.rollback();

      return res.status(409).json({
        message: 'Cannot delete this event because students are registered.'
      });
    }

    // Delete only the event without registrations.
    await connection.execute(
      'DELETE FROM events WHERE event_id = ?',
      [eventId]
    );

    await connection.commit();

    res.json({
      message: 'Event deleted successfully!'
    });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }

    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'Cannot delete this event because related records exist.'
      });
    }

    console.error('Delete event error:', error.message);

    res.status(500).json({
      message: 'Unable to delete event.'
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Start Node.js server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
