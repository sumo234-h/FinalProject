
# CampusConnect — Student Event Registration System

Course: Database Systems  
Assignment: Final Project  
Submission Date: December 3, 2026  

Team Members:
- Jammes Kabbah — Frontend Development (34%)
- Najeeb Phillips — SQL Database Development (33%)
- Dayon Turrentine — Backend Development (33%)

---

## 1. Introduction

CampusConnect is a full-stack, database-driven web application designed to help college students discover and register for campus events.

College campuses organize many activities, including academic workshops, career networking opportunities, sporting events, social gatherings, and community service programs.

CampusConnect provides a centralized platform where students can browse these events, register to participate, view their registrations, and cancel registrations when necessary.

The project demonstrates how a relational database can support a practical web application through communication between a React frontend, an Express backend, and a MySQL database.

## 2. Project Objectives

The main objectives of CampusConnect are to:

1. Develop a functional student event registration system.
2. Store student, event, location, category, and registration information in a relational database.
3. Implement SQL SELECT, INSERT INTO, UPDATE, and DELETE operations.
4. Demonstrate relationships between tables using SQL JOIN.
5. Prevent duplicate event registrations.
6. Provide an interface for managing campus events.
7. Demonstrate the integration of frontend, backend, and database technologies.

## 3. Technologies Used

### Frontend

 React: Used to build the interactive user interface.

JavaScript and JSX: Used to implement application logic, forms, event cards, and user interactions.

CSS: Used to style the application with a responsive red, white, and black design.

Vite: Used as the frontend development environment.

### Backend

Node.js:Provides the JavaScript runtime for the server.

Express: Handles HTTP requests and implements the application's REST API endpoints.

mysql2/promise: Connects the Express backend to the MySQL database.

dotenv: Loads database configuration from environment variables.

### Database

MySQL: Stores application data in related tables.

MySQL Workbench: Used to design the database, create the EER diagram, write SQL queries, and examine stored records.

### Version Control

Git and GitHub: Used to manage the project source code and submit files through the FinalProject repository.

## 4. System Architecture

CampusConnect follows a three-tier architecture.

### Presentation Layer

The React frontend displays event information, registration forms, and the Admin Dashboard.

### Application Layer

The Express backend receives requests, validates submitted information, executes database operations, and returns JSON responses.

### Data Layer

The MySQL database stores information about students, events, locations, categories, and registrations.

The communication process is:

React Frontend → Express Backend → MySQL Database

The backend retrieves or modifies the required information and returns the result to React for display.

## 5. Database Design

The CampusConnect database is named `campusconnect`.

It contains five related tables.

### 5.1 Students Table

The `students` table stores information about students.

Its attributes include:

- `student_id`: Primary key
- `first_name`: Student's first name
- `last_name`: Student's last name
- `email`: Unique email address

Each student is assigned a unique student ID.

### 5.2 Locations Table

The `locations` table stores campus event locations.

Its attributes include:

- `location_id`: Primary key
- `building_name`: Name of the campus building
- `room_number`: Specific room or area

A location can be associated with multiple events.

### 5.3 Categories Table

The `categories` table organizes events into groups.

Its attributes include:

- `category_id`: Primary key
- `category_name`: Unique category name

The application includes Academic, Sports, Career, Social, and Community Service categories.

### 5.4 Events Table

The `events` table stores campus event information.

Its attributes include:

- `event_id`: Primary key
- `event_name`: Name of the event
- `event_date`: Scheduled date
- `event_time`: Scheduled time
- `description`: Event details
- `location_id`: Foreign key referencing locations
- `category_id`: Foreign key referencing categories

Each event belongs to one category and is assigned to one location.

### 5.5 Registrations Table

The `registrations` table connects students with events.

Its attributes include:

- `registration_id`: Primary key
- `student_id`: Foreign key referencing students
- `event_id`: Foreign key referencing events
- `registration_date`: Date and time of registration

A unique constraint on `student_id` and `event_id` prevents the same student from registering for an event multiple times.

## 6. Database Relationships and Normalization

The database uses primary keys and foreign keys to maintain relationships between tables.

Its relationships include:

1. One student can have many registrations.
2. One event can have many registrations.
3. One location can be associated with many events.
4. One category can contain many events.

Students and events have a many-to-many relationship implemented through the registrations table.

The database separates students, locations, categories, events, and registrations into individual tables to reduce unnecessary duplication and support data consistency.

An Entity-Relationship diagram was created using MySQL Workbench to illustrate these tables and relationships.

EER Diagram: See the CampusConnect EER diagram included with the project documentation.

## 7. SQL Operations

CampusConnect implements the required SQL operations through its backend API.

### 7.1 SELECT

SELECT retrieves information stored in the database.

CampusConnect uses SELECT to display available events and retrieve student registrations.

Example:

```sql
SELECT event_id, event_name, event_date, event_time
FROM events
ORDER BY event_date, event_time;
```

### 7.2 INSERT INTO

INSERT INTO adds new records to database tables.

The application uses INSERT INTO when a student registers for an event and when an administrator creates a new event.

Example:

```sql
INSERT INTO registrations (student_id, event_id)
VALUES (?, ?);
```

The placeholders represent values safely supplied through the backend.

### 7.3 UPDATE

UPDATE modifies existing records.

The Admin Dashboard allows event names, dates, times, descriptions, locations, and categories to be edited.

Example:

```sql
UPDATE events
SET event_name = ?, event_date = ?, event_time = ?
WHERE event_id = ?;
```

### 7.4 DELETE

DELETE removes existing records.

Students can cancel registrations, and the Admin Dashboard can delete events that have no registered students.

Example:

```sql
DELETE FROM registrations
WHERE registration_id = ?;
```

### 7.5 INNER JOIN

INNER JOIN combines records from related database tables.

CampusConnect joins events with locations and categories to display complete event details.

Example:

```sql
SELECT
    e.event_name,
    l.building_name,
    l.room_number,
    c.category_name
FROM events e
INNER JOIN locations l
    ON e.location_id = l.location_id
INNER JOIN categories c
    ON e.category_id = c.category_id;
```

### 7.6 COUNT and GROUP BY

COUNT and GROUP BY can be used to determine how many students registered for each event.

Example:

```sql
SELECT
    e.event_name,
    COUNT(r.registration_id) AS total_registrations
FROM events e
LEFT JOIN registrations r
    ON e.event_id = r.event_id
GROUP BY e.event_id, e.event_name;
```

This query also includes events with zero registrations.

## 8. Application Functionalities

### 8.1 Browse Campus Events

Students can view available campus events on the Home page.

Each event displays its name, description, date, time, location, and category.

### 8.2 Filter Events by Category

Students can select event categories, such as Academic, Sports, Career, Social, and Community Service.

The frontend filters the displayed event list without requiring a separate database request.

### 8.3 Student Registration

Students can register for campus events by entering their first name, last name, and email address.

The frontend sends the registration information to the Express backend.

The backend validates the information and stores the registration in MySQL.

### 8.4 Duplicate Registration Prevention

The database uses a unique constraint on the combination of student ID and event ID.

If a student attempts to register for the same event twice, the backend rejects the duplicate and returns an error message.

### 8.5 View Student Registrations

The My Registrations page allows students to search for registrations by entering an email address.

The backend uses INNER JOIN to retrieve student and event information.

### 8.6 Cancel Registration

Students can cancel an existing registration.

The application requests confirmation before sending a DELETE request to the backend.

The corresponding registration record is removed from MySQL.

### 8.7 Add New Events

The Admin Dashboard contains a form for creating campus events.

The backend validates the event information before inserting a new record into the events table.

### 8.8 Edit Existing Events

The Admin Dashboard allows event information to be updated.

Changes are submitted to the Express backend and saved using SQL UPDATE.

### 8.9 Delete Events

The Admin Dashboard allows events to be deleted.

The backend checks whether an event has existing student registrations.

Events with registered students cannot be deleted through this feature.

## 9. Testing and Results

CampusConnect was tested using the React website, Express backend, and MySQL Workbench.

The following functionality was demonstrated:

| Test | Result |
|---|---|
| Connect Express to MySQL | Successful |
| Retrieve campus events | Successful |
| Display event locations and categories | Successful |
| Open student registration form | Successful |
| Submit student registration | Successful |
| Retrieve student registrations | Successful |
| Reject duplicate registration | Successful |
| Cancel student registration | Previously tested successfully |
| Add new event | Previously tested successfully |
| Edit event | Previously tested successfully |
| Delete event | Previously tested successfully |
| Retrieve joined SQL data in Workbench | Successful |
| Display five-table EER diagram | Successful |

A test student registration was also retrieved using a SQL INNER JOIN query, confirming that the application stores and retrieves registration records.

## 10. Error Handling and Security Considerations

CampusConnect includes server-side input validation, parameterized database queries, and error responses.

The application checks submitted information, including required fields, email format, valid event identifiers, and foreign key references.

Duplicate event registrations are rejected.

Database passwords are stored in a local `.env` file, which is excluded from Git through `.gitignore`.

The current system is a classroom prototype and does not include authentication, authorization, or email ownership verification.

The Admin Dashboard is not protected by a login system, and registration lookup and cancellation rely on demonstration-style identification.

Therefore, the application is intended for local academic demonstration and should not be publicly deployed without additional security protections.

## 11. Project Limitations

Although CampusConnect implements the required database functionality, several improvements could be made in future development.

Possible enhancements include:

- Student accounts and secure login
- Administrator authentication and authorization
- Email address verification
- Event registration capacity limits
- Automated registration confirmation messages
- Enhanced event search and filtering
- Deployment to a secure hosted environment

These improvements are outside the current project's implemented scope.

## 12. Team Contributions

The overall project contribution percentages were agreed upon as follows:

| Team Member | Responsibility | Contribution |
|---|---|---|
| Jammes Kabbah | Frontend Development | 34% |
| Najeeb Phillips | SQL Database Development | 33% |
| Dayon Turrentine | Backend Server Development | 33% |
| Total | | 100% |

The detailed individual contribution statements are documented separately in `ranking.html`.

## 13. Conclusion

CampusConnect demonstrates the design and implementation of a relational database-driven web application.

The project integrates React, Node.js, Express, and MySQL to provide a functional campus event registration system.

Students can browse events, register, view their registrations, and cancel registrations. The Admin Dashboard supports event creation, editing, and deletion.

The database implements the required SQL SELECT, INSERT INTO, UPDATE, and DELETE operations, along with JOIN queries that connect related tables.

Overall, CampusConnect demonstrates practical database design, relational integrity, full-stack application integration, and meaningful SQL functionality.

---

GitHub Repository:
https://github.com/sumo234-h/FinalProject

Submission Date: December 3, 2026

### CampusConnect EER Diagram

The following Entity-Relationship diagram illustrates
the five related tables in the CampusConnect database
and their primary key and foreign key relationships.

![CampusConnect EER Diagram](image.png)
