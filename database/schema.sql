-- ============================================================================
-- Campus Matrix Database Schema
-- ============================================================================
-- This schema defines all tables and relationships for the Campus Matrix
-- platform. Execute this file to initialize the database structure.
-- ============================================================================

-- Drop existing tables if they exist (careful in production!)
-- Uncomment to reset database
-- DROP TABLE IF EXISTS timetables;
-- DROP TABLE IF EXISTS rooms;
-- DROP TABLE IF EXISTS floors;
-- DROP TABLE IF EXISTS blocks;
-- DROP TABLE IF EXISTS project_links;
-- DROP TABLE IF EXISTS projects;
-- DROP TABLE IF EXISTS users;

-- ============================================================================
-- USERS TABLE
-- ============================================================================
-- Stores user account information
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique user identifier',
  name VARCHAR(255) NOT NULL COMMENT 'User full name',
  email VARCHAR(255) NOT NULL UNIQUE COMMENT 'User email address',
  college VARCHAR(255) COMMENT 'College/University name',
  password_hash VARCHAR(255) NOT NULL COMMENT 'Bcrypt hashed password',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Account creation time',
  
  INDEX idx_email (email) COMMENT 'Index for email lookups',
  INDEX idx_college (college) COMMENT 'Index for college filtering'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='User accounts and authentication';

-- ============================================================================
-- PROJECTS TABLE
-- ============================================================================
-- Stores campus/building project information with geographic boundaries
CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique project identifier',
  owner_id INT NOT NULL COMMENT 'User ID of project owner',
  title VARCHAR(255) NOT NULL COMMENT 'Project name/title',
  canvas_width INT COMMENT 'Canvas width in pixels/units',
  canvas_height INT COMMENT 'Canvas height in pixels/units',
  top_left_lat DECIMAL(10, 8) COMMENT 'Top-left corner latitude',
  top_left_lng DECIMAL(11, 8) COMMENT 'Top-left corner longitude',
  bottom_right_lat DECIMAL(10, 8) COMMENT 'Bottom-right corner latitude',
  bottom_right_lng DECIMAL(11, 8) COMMENT 'Bottom-right corner longitude',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Project creation time',
  
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References user who owns this project',
  
  INDEX idx_owner_id (owner_id) COMMENT 'Index for owner lookups',
  INDEX idx_title (title) COMMENT 'Index for title searches',
  INDEX idx_created_at (created_at) COMMENT 'Index for date filtering'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Campus/building projects with geographic boundaries';

-- ============================================================================
-- PROJECT_LINKS TABLE
-- ============================================================================
-- Stores shareable tokens for project access
CREATE TABLE IF NOT EXISTS project_links (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique link identifier',
  project_id INT NOT NULL COMMENT 'Project being shared',
  token VARCHAR(255) NOT NULL UNIQUE COMMENT 'Unique shareable token',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Link creation time',
  
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References the shared project',
  
  INDEX idx_token (token) COMMENT 'Index for token lookups',
  INDEX idx_project_id (project_id) COMMENT 'Index for project lookups'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Shareable links for project access';

-- ============================================================================
-- BLOCKS TABLE
-- ============================================================================
-- Stores building blocks/structures within a project
CREATE TABLE IF NOT EXISTS blocks (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique block identifier',
  project_id INT NOT NULL COMMENT 'Parent project',
  name VARCHAR(255) NOT NULL COMMENT 'Block name (e.g., Building A)',
  x INT COMMENT 'X coordinate on canvas',
  y INT COMMENT 'Y coordinate on canvas',
  width INT COMMENT 'Block width on canvas',
  height INT COMMENT 'Block height on canvas',
  
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References parent project',
  
  INDEX idx_project_id (project_id) COMMENT 'Index for project lookups',
  INDEX idx_name (name) COMMENT 'Index for name searches',
  UNIQUE KEY uk_project_name (project_id, name) COMMENT 'Unique block names per project'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Building blocks/structures within projects';

-- ============================================================================
-- FLOORS TABLE
-- ============================================================================
-- Stores floors within blocks
CREATE TABLE IF NOT EXISTS floors (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique floor identifier',
  block_id INT NOT NULL COMMENT 'Parent block',
  floor_number INT NOT NULL COMMENT 'Floor number (0 for ground, negative for basement)',
  
  FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References parent block',
  
  INDEX idx_block_id (block_id) COMMENT 'Index for block lookups',
  UNIQUE KEY uk_block_floor (block_id, floor_number) COMMENT 'Unique floors per block'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Floors within building blocks';

-- ============================================================================
-- ROOMS TABLE
-- ============================================================================
-- Stores rooms/spaces within floors
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique room identifier',
  floor_id INT NOT NULL COMMENT 'Parent floor',
  name VARCHAR(255) NOT NULL COMMENT 'Room name/number',
  room_type VARCHAR(50) COMMENT 'Room type (classroom, lab, office, etc)',
  branch VARCHAR(100) COMMENT 'Department/branch name',
  x INT COMMENT 'X coordinate on canvas',
  y INT COMMENT 'Y coordinate on canvas',
  width INT COMMENT 'Room width on canvas',
  height INT COMMENT 'Room height on canvas',
  capacity INT COMMENT 'Room seating/standing capacity',
  latitude DECIMAL(10, 8) COMMENT 'Room center latitude',
  longitude DECIMAL(11, 8) COMMENT 'Room center longitude',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Room creation time',
  
  FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References parent floor',
  
  INDEX idx_floor_id (floor_id) COMMENT 'Index for floor lookups',
  INDEX idx_name (name) COMMENT 'Index for room name searches',
  INDEX idx_room_type (room_type) COMMENT 'Index for room type filtering',
  INDEX idx_branch (branch) COMMENT 'Index for branch filtering',
  INDEX idx_location (latitude, longitude) COMMENT 'Index for geographic queries',
  UNIQUE KEY uk_floor_name (floor_id, name) COMMENT 'Unique room names per floor'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Rooms and spaces within floors';

-- ============================================================================
-- TIMETABLES TABLE
-- ============================================================================
-- Stores class schedules and room bookings
CREATE TABLE IF NOT EXISTS timetables (
  id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Unique timetable entry identifier',
  room_id INT NOT NULL COMMENT 'Room being scheduled',
  day VARCHAR(20) NOT NULL COMMENT 'Day of week (Monday-Sunday)',
  start_time TIME NOT NULL COMMENT 'Start time of class/event',
  end_time TIME NOT NULL COMMENT 'End time of class/event',
  subject VARCHAR(255) COMMENT 'Class/event name',
  lecturer VARCHAR(255) COMMENT 'Instructor/lecturer name',
  batch VARCHAR(100) COMMENT 'Student batch/section',
  notes TEXT COMMENT 'Additional notes',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Schedule creation time',
  
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE ON UPDATE CASCADE
    COMMENT 'References the scheduled room',
  
  INDEX idx_room_id (room_id) COMMENT 'Index for room lookups',
  INDEX idx_day (day) COMMENT 'Index for day filtering',
  INDEX idx_time_range (start_time, end_time) COMMENT 'Index for time slot queries',
  INDEX idx_subject (subject) COMMENT 'Index for subject searches',
  INDEX idx_room_day_time (room_id, day, start_time, end_time) 
    COMMENT 'Composite index for availability checking'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci 
  COMMENT='Class schedules and room bookings';

-- ============================================================================
-- SAMPLE DATA (Optional - Uncomment to populate test data)
-- ============================================================================

-- INSERT INTO users (name, email, college, password_hash) VALUES
-- ('John Doe', 'john@example.com', 'MIT', '$2b$10$...'),
-- ('Jane Smith', 'jane@example.com', 'Stanford', '$2b$10$...');

-- INSERT INTO projects (owner_id, title, canvas_width, canvas_height, 
--   top_left_lat, top_left_lng, bottom_right_lat, bottom_right_lng) VALUES
-- (1, 'Campus A', 1000, 1000, 37.7749, -122.4194, 37.7748, -122.4190);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================
-- Use these queries to verify schema creation:
--
-- SHOW TABLES;
-- DESCRIBE users;
-- DESCRIBE projects;
-- DESCRIBE project_links;
-- DESCRIBE blocks;
-- DESCRIBE floors;
-- DESCRIBE rooms;
-- DESCRIBE timetables;
--
-- Check foreign keys:
-- SELECT CONSTRAINT_NAME, TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME
-- FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
-- WHERE TABLE_SCHEMA = 'campus_matrix' AND REFERENCED_TABLE_NAME IS NOT NULL;
--
-- ============================================================================
