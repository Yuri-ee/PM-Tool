-- Liners Booking Monitoring System — Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS shipping_booking
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE shipping_booking;

-- ============================================================
-- 5.1 Configuration / Master Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  port_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  module_key VARCHAR(30) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

ALTER TABLE branches
  ADD CONSTRAINT fk_branches_port
  FOREIGN KEY (port_id) REFERENCES ports(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS terminal_depots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(150) NOT NULL,
  port_id INT NOT NULL,
  depot_group VARCHAR(20) NULL COMMENT 'tag, ilo, dvo, cbo, zam, ges, mixed',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_depot_code_port (code, port_id),
  FOREIGN KEY (port_id) REFERENCES ports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  port_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (port_id) REFERENCES ports(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vessels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  accreditation_status ENUM('pending','accredited','suspended','expired') NOT NULL DEFAULT 'pending',
  contact_person VARCHAR(150) NULL,
  contact_email VARCHAR(150) NULL,
  contact_phone VARCHAR(50) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS shippers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  customer_id INT NULL,
  address TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consignees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  address TEXT NULL,
  contact_phone VARCHAR(50) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NULL,
  branch_id INT NOT NULL,
  department_id INT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (department_id) REFERENCES departments(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles_permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  department_id INT NOT NULL,
  module_name VARCHAR(50) NOT NULL,
  permission_level TINYINT NOT NULL DEFAULT 0 COMMENT '0=None, 1=View, 2=Edit branch, 3=Edit all',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_dept_module (department_id, module_name),
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reference_number_sequences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sequence_type VARCHAR(20) NOT NULL COMMENT 'BOOKING, CRO, TDN, EIR, BL, DO, INVOICE',
  branch_id INT NULL,
  year INT NOT NULL,
  last_number INT NOT NULL DEFAULT 0,
  prefix VARCHAR(20) NULL,
  UNIQUE KEY uk_seq_type_branch_year (sequence_type, branch_id, year),
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- 5.2 Transactional Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_no VARCHAR(30) NOT NULL UNIQUE,
  status ENUM(
    'draft','csr_out_complete','dispatch_out_complete','docs_out_complete',
    'in_transit','csr_in_complete','dispatch_in_complete','docs_in_complete',
    'ec_complete','billing_complete','closed','cancelled'
  ) NOT NULL DEFAULT 'draft',

  -- CSR-OUT fields
  origin_branch_id INT NOT NULL,
  destination_branch_id INT NOT NULL,
  customer_id INT NULL,
  shipper_id INT NULL,
  pol_id INT NOT NULL COMMENT 'Port of Loading',
  pod_id INT NOT NULL COMMENT 'Port of Destination',
  place_of_acceptance_id INT NULL,
  place_of_delivery_id INT NULL,
  vessel_id INT NULL,
  voyage_no VARCHAR(50) NULL,
  container_type VARCHAR(20) NULL,
  container_qty INT NOT NULL DEFAULT 1,
  container_no VARCHAR(20) NULL,
  seal_no VARCHAR(30) NULL,
  transport_service VARCHAR(50) NULL,
  charges_remarks TEXT NULL,
  cro_no VARCHAR(30) NULL,

  -- CSR-IN fields (denormalized for quick access)
  consignee_id INT NULL,
  delivery_address TEXT NULL,

  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (origin_branch_id) REFERENCES branches(id),
  FOREIGN KEY (destination_branch_id) REFERENCES branches(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (shipper_id) REFERENCES shippers(id),
  FOREIGN KEY (consignee_id) REFERENCES consignees(id),
  FOREIGN KEY (pol_id) REFERENCES ports(id),
  FOREIGN KEY (pod_id) REFERENCES ports(id),
  FOREIGN KEY (place_of_acceptance_id) REFERENCES places(id),
  FOREIGN KEY (place_of_delivery_id) REFERENCES places(id),
  FOREIGN KEY (vessel_id) REFERENCES vessels(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_csr_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  consignee_id INT NULL,
  delivery_address TEXT NULL,
  container_no_confirmed VARCHAR(20) NULL,
  seal_no_confirmed VARCHAR(30) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (consignee_id) REFERENCES consignees(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_dispatch_out (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  tdn_no VARCHAR(30) NULL,
  appointment_date DATE NULL,
  trucker_name VARCHAR(150) NULL,
  trucker_plate VARCHAR(30) NULL,
  driver_name VARCHAR(150) NULL,
  driver_contact VARCHAR(50) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_dispatch_hustling_out (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  from_depot_id INT NULL,
  to_depot_id INT NULL,
  trucker_name VARCHAR(150) NULL,
  trucker_plate VARCHAR(30) NULL,
  transfer_date DATE NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (from_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (to_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_dispatch_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  tdn_no VARCHAR(30) NULL,
  appointment_date DATE NULL,
  trucker_name VARCHAR(150) NULL,
  trucker_plate VARCHAR(30) NULL,
  driver_name VARCHAR(150) NULL,
  driver_contact VARCHAR(50) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_dispatch_hustling_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  from_depot_id INT NULL,
  to_depot_id INT NULL,
  trucker_name VARCHAR(150) NULL,
  trucker_plate VARCHAR(30) NULL,
  transfer_date DATE NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (from_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (to_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_docs_out (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  pickup_mty_date DATE NULL,
  gate_in_date DATE NULL,
  gate_in_depot_id INT NULL,
  seal_no VARCHAR(30) NULL,
  bl_no VARCHAR(30) NULL,
  bl_date DATE NULL,
  shipment_status VARCHAR(50) NULL,
  eir_no VARCHAR(30) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (gate_in_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_docs_hustling_out (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  from_depot_id INT NULL,
  to_depot_id INT NULL,
  transfer_date DATE NULL,
  document_ref VARCHAR(50) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (from_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (to_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_docs_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  do_no VARCHAR(30) NULL,
  do_date DATE NULL,
  delivery_date DATE NULL,
  payment_status_ref VARCHAR(50) NULL,
  delivery_remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_ec_hustling_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  from_depot_id INT NULL,
  to_depot_id INT NULL,
  transfer_date DATE NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (from_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (to_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_ec_in (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  return_depot_id INT NULL,
  return_date DATE NULL,
  container_condition VARCHAR(50) NULL,
  eir_no VARCHAR(30) NULL,
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (return_depot_id) REFERENCES terminal_depots(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS billing (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  invoice_no VARCHAR(30) NULL,
  invoice_date DATE NULL,
  customer_id INT NULL,
  payment_mode VARCHAR(50) NULL,
  payment_status ENUM('unpaid','partial','paid','waived') NOT NULL DEFAULT 'unpaid',
  amount DECIMAL(12,2) NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'PHP',
  remarks TEXT NULL,
  completed_by INT NULL,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (completed_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ============================================================
-- 5.3 System Tables
-- ============================================================

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NULL,
  user_id INT NULL,
  action VARCHAR(50) NOT NULL,
  module VARCHAR(50) NULL,
  table_name VARCHAR(50) NULL,
  record_id INT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_booking (booking_id),
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  module VARCHAR(50) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(50) NULL,
  uploaded_by INT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- Indexes for common queries
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_origin ON bookings(origin_branch_id);
CREATE INDEX idx_bookings_destination ON bookings(destination_branch_id);
CREATE INDEX idx_bookings_created ON bookings(created_at);
