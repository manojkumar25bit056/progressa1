-- Progressa Community Initiatives Platform
-- MySQL Database Schema

CREATE DATABASE IF NOT EXISTS progressa_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE progressa_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  password_salt VARCHAR(64) NOT NULL,
  role ENUM('admin', 'manager', 'member') NOT NULL DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Initiatives Table
CREATE TABLE IF NOT EXISTS initiatives (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  manager_id INT UNSIGNED NULL,
  manager_name VARCHAR(120) NOT NULL,
  location VARCHAR(180) NULL,
  status ENUM('not-started', 'in-progress', 'on-hold', 'completed', 'cancelled') NOT NULL DEFAULT 'not-started',
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  progress TINYINT UNSIGNED NOT NULL DEFAULT 0,
  volunteers INT UNSIGNED NOT NULL DEFAULT 0,
  start_date DATE NULL,
  deadline DATE NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_initiatives_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_initiatives_manager FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_initiatives_status (status),
  INDEX idx_initiatives_deadline (deadline)
) ENGINE=InnoDB;

-- 4. Tasks Table
CREATE TABLE IF NOT EXISTS tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  initiative_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  assigned_user_id INT UNSIGNED NULL,
  assignee_name VARCHAR(120) NULL,
  deadline DATE NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_initiative FOREIGN KEY (initiative_id) REFERENCES initiatives(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_tasks_initiative (initiative_id),
  INDEX idx_tasks_completed (is_completed)
) ENGINE=InnoDB;

-- 5. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  type ENUM('initiative', 'task', 'deadline', 'update') NOT NULL DEFAULT 'update',
  message VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- 6. Comments Table
CREATE TABLE IF NOT EXISTS comments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  initiative_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NULL,
  author_name VARCHAR(120) NOT NULL,
  comment_type ENUM('comment', 'suggestion', 'question') NOT NULL DEFAULT 'comment',
  body TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_initiative FOREIGN KEY (initiative_id) REFERENCES initiatives(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_comments_initiative (initiative_id)
) ENGINE=InnoDB;

-- 7. Activity Records Table
CREATE TABLE IF NOT EXISTS activity_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  initiative_id INT UNSIGNED NULL,
  user_id INT UNSIGNED NULL,
  event_type ENUM('created', 'task', 'progress', 'status', 'completed', 'comment', 'system') NOT NULL DEFAULT 'system',
  description VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_initiative FOREIGN KEY (initiative_id) REFERENCES initiatives(id) ON DELETE SET NULL,
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_activity_type (event_type),
  INDEX idx_activity_created (created_at)
) ENGINE=InnoDB;

-- Seed Standard Categories
INSERT IGNORE INTO categories (name, description) VALUES
  ('Education', 'Workshops, literacy drives, and community learning programs.'),
  ('Environment', 'Parks, cleanups, planting, and sustainability projects.'),
  ('Social Welfare', 'Food banks, shelters, and neighborhood support programs.'),
  ('Technology', 'Digital access, civic tech, and infrastructure modernization.'),
  ('Healthcare', 'Wellness clinics, produce markets, and health education.'),
  ('Community Development', 'Arts, culture, safety, and local engagement initiatives.');
