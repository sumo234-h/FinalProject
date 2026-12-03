-- *** Full names: Jammes Kabbah, Najeeb Phillips, Dayon Turrentine
-- *** Course title: Database Systems
-- *** Submission date: December 3, 2026
-- *** Assignment: Final Project - CampusConnect
-- *** Purpose: MySQL database creation, relationships, sample data, and queries

CREATE DATABASE campusconnect;

USE campusconnect;

CREATE TABLE students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE
);  


CREATE TABLE locations (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    building_name VARCHAR(100) NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    UNIQUE (building_name, room_number)
);

CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE events (
    event_id INT AUTO_INCREMENT PRIMARY KEY,
    event_name VARCHAR(100) NOT NULL,
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    description TEXT,
    location_id INT NOT NULL,
    category_id INT NOT NULL,

    FOREIGN KEY (location_id)
        REFERENCES locations(location_id),

    FOREIGN KEY (category_id)
        REFERENCES categories(category_id)
);

CREATE TABLE registrations (
    registration_id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    event_id INT NOT NULL,
    registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (student_id)
        REFERENCES students(student_id),

    FOREIGN KEY (event_id)
        REFERENCES events(event_id),

    UNIQUE (student_id, event_id)
);


INSERT INTO categories (category_name)
VALUES
    ('Academic'),
    ('Sports'),
    ('Career'),
    ('Social'),
    ('Community Service');

INSERT INTO locations (building_name, room_number)
VALUES
    ('Student Center', '101'),
    ('Science Building', '205'),
    ('Library', 'Conference Room'),
    ('Athletic Center', 'Gym'),
    ('Business Building', 'Room 310');
    
   INSERT INTO students (first_name, last_name, email)
VALUES
    ('John', 'Smith', 'john.smith@example.com'),
    ('Sarah', 'Johnson', 'sarah.johnson@example.com'),
    ('Michael', 'Brown', 'michael.brown@example.com'),
    ('Emily', 'Davis', 'emily.davis@example.com'),
    ('David', 'Wilson', 'david.wilson@example.com');
    
  
  INSERT INTO events
(event_name, event_date, event_time, description, location_id, category_id)
VALUES
('Computer Science Workshop', '2026-12-05', '14:00:00',
 'Learn basic programming skills', 2, 1),

('Basketball Watch Party', '2026-12-06', '18:00:00',
 'Watch basketball with other students', 4, 2),

('Career Networking Event', '2026-12-07', '13:00:00',
 'Meet professionals and explore careers', 5, 3),

('International Food Festival', '2026-12-08', '17:00:00',
 'Explore foods from different cultures', 1, 4),

('Campus Volunteer Day', '2026-12-09', '09:00:00',
 'Participate in community service', 3, 5);
 

INSERT INTO registrations (student_id, event_id)
VALUES
    (1, 1),
    (1, 3),
    (2, 2),
    (3, 1),
    (4, 4),
    (5, 5);


-- CAMPUSCONNECT - FINAL PROJECT PRESENTATION
-- 5 IMPORTANT SQL QUERIES

-- QUERY 1: SHOW ALL FIVE DATABASE TABLES
-- Shows the five related tables used in CampusConnect.
-- Demonstrates the structure of our database.

SHOW TABLES;

-- QUERY 2: DISPLAY ALL CAMPUS EVENTS (SELECT)

-- Retrieves all campus events stored in MySQL.
-- Demonstrates the SQL SELECT statement.

SELECT
    event_id,
    event_name,
    event_date,
    event_time,
    description
FROM events
ORDER BY event_date, event_time;



-- QUERY 3: INNER JOIN - EVENTS, LOCATIONS, CATEGORIES

-- Connects three tables using INNER JOIN.
-- Shows each event with its building, room and category.
-- This information is displayed on our React website.

SELECT
    e.event_name,
    e.event_date,
    e.event_time,
    l.building_name,
    l.room_number,
    c.category_name
FROM events e
INNER JOIN locations l
    ON e.location_id = l.location_id
INNER JOIN categories c
    ON e.category_id = c.category_id
ORDER BY e.event_date;



-- QUERY 4: INNER JOIN - STUDENT REGISTRATIONS

-- Connects students, registrations and events.
-- Shows which student registered for which event.
-- Demonstrates the My Registrations website feature.

SELECT
    s.first_name,
    s.last_name,
    s.email,
    e.event_name,
    r.registration_date
FROM registrations r
INNER JOIN students s
    ON r.student_id = s.student_id
INNER JOIN events e
    ON r.event_id = e.event_id
ORDER BY r.registration_date DESC;


-- QUERY 5: COUNT REGISTRATIONS USING GROUP BY

-- Counts how many students registered for each event.
-- Demonstrates COUNT, GROUP BY and LEFT JOIN.
-- Includes events with zero registrations.

SELECT
    e.event_name,
    COUNT(r.registration_id) AS total_registrations
FROM events e
LEFT JOIN registrations r
    ON e.event_id = r.event_id
GROUP BY e.event_id, e.event_name
ORDER BY total_registrations DESC;
