-- Liners Booking Monitoring System — Master Data Seed
-- Derived from MASTERDATA_.xlsx structure (representative sample data)

USE shipping_booking;

-- Departments (5 fixed modules)
INSERT INTO departments (code, name, module_key) VALUES
  ('CSR', 'Customer Service', 'csr'),
  ('DISP', 'Dispatching', 'dispatching'),
  ('DOCS', 'Documentation', 'documentation'),
  ('EC', 'Equipment Control', 'equipment-control'),
  ('BILL', 'Billing', 'billing');

-- Ports (9 ports from master data)
INSERT INTO ports (code, name) VALUES
  ('MNL', 'Manila'),
  ('CEB', 'Cebu'),
  ('DVO', 'Davao'),
  ('ILO', 'Iloilo'),
  ('ZAM', 'Zamboanga'),
  ('GES', 'General Santos'),
  ('TAG', 'Tagbilaran'),
  ('CBO', 'Cagayan de Oro'),
  ('CDO', 'Cagayan de Oro Alt');

-- Branches (one per staffed port)
INSERT INTO branches (code, name, port_id) VALUES
  ('MNL', 'Manila Branch', 1),
  ('CEB', 'Cebu Branch', 2),
  ('DVO', 'Davao Branch', 3),
  ('ILO', 'Iloilo Branch', 4),
  ('ZAM', 'Zamboanga Branch', 5),
  ('GES', 'General Santos Branch', 6),
  ('TAG', 'Tagbilaran Branch', 7),
  ('CBO', 'Cagayan de Oro Branch', 8);

-- Vessels (5 from master data)
INSERT INTO vessels (code, name) VALUES
  ('MV-STAR', 'MV Star Navigator'),
  ('MV-PACIFIC', 'MV Pacific Voyager'),
  ('MV-ISLAND', 'MV Island Express'),
  ('MV-TRADE', 'MV Trade Wind'),
  ('MV-ARCH', 'MV Archipelago');

-- Terminal Depots (~40 depots grouped by port)
INSERT INTO terminal_depots (code, name, port_id, depot_group) VALUES
  -- Manila (MNL)
  ('MNL-ICT', 'ICTSI Manila International Container Terminal', 1, 'tag'),
  ('MNL-ATI', 'Asian Terminals Inc. - Manila', 1, 'tag'),
  ('MNL-SMIC', 'SMIC Port Terminal', 1, 'tag'),
  ('MNL-HUTCH', 'Hutchison Ports Manila', 1, 'tag'),
  ('MNL-DEPOT1', 'Manila Empty Depot 1', 1, 'mixed'),
  ('MNL-DEPOT2', 'Manila Empty Depot 2', 1, 'mixed'),
  -- Cebu (CEB)
  ('CEB-ICT', 'Cebu International Port', 2, 'cbo'),
  ('CEB-ATI', 'ATI Cebu Container Terminal', 2, 'cbo'),
  ('CEB-DEPOT1', 'Cebu Empty Depot North', 2, 'mixed'),
  ('CEB-DEPOT2', 'Cebu Empty Depot South', 2, 'mixed'),
  ('CEB-MEPZ', 'MEPZ Container Yard', 2, 'cbo'),
  -- Davao (DVO)
  ('DVO-Sasa', 'Sasa Port Davao', 3, 'dvo'),
  ('DVO-DEPOT1', 'Davao Empty Depot', 3, 'dvo'),
  ('DVO-DEPOT2', 'Davao South Depot', 3, 'mixed'),
  ('DVO-TDI', 'TDI Davao Terminal', 3, 'dvo'),
  -- Iloilo (ILO)
  ('ILO-Port', 'Iloilo Commercial Port Complex', 4, 'ilo'),
  ('ILO-DEPOT1', 'Iloilo Empty Depot', 4, 'ilo'),
  ('ILO-DEPOT2', 'Iloilo Container Yard', 4, 'mixed'),
  -- Zamboanga (ZAM)
  ('ZAM-Port', 'Zamboanga International Port', 5, 'zam'),
  ('ZAM-DEPOT1', 'Zamboanga Empty Depot', 5, 'zam'),
  ('ZAM-DEPOT2', 'Zamboanga South Yard', 5, 'mixed'),
  -- General Santos (GES)
  ('GES-Makar', 'Makar Wharf General Santos', 6, 'ges'),
  ('GES-DEPOT1', 'GenSan Empty Depot', 6, 'ges'),
  ('GES-DEPOT2', 'GenSan Container Terminal', 6, 'mixed'),
  -- Tagbilaran (TAG)
  ('TAG-Port', 'Tagbilaran Port', 7, 'tag'),
  ('TAG-DEPOT1', 'Tagbilaran Empty Depot', 7, 'tag'),
  -- Cagayan de Oro (CBO)
  ('CBO-Port', 'Cagayan de Oro Port', 8, 'cbo'),
  ('CBO-DEPOT1', 'CDO Empty Depot', 8, 'cbo'),
  ('CBO-DEPOT2', 'CDO Container Yard', 8, 'mixed'),
  -- Mixed/fallback depots
  ('MIXED-01', 'Shared Depot Alpha', 1, 'mixed'),
  ('MIXED-02', 'Shared Depot Beta', 2, 'mixed'),
  ('MIXED-03', 'Shared Depot Gamma', 3, 'mixed'),
  ('MIXED-04', 'Shared Depot Delta', 4, 'mixed'),
  ('MIXED-05', 'Shared Depot Epsilon', 5, 'mixed'),
  ('MIXED-06', 'Shared Depot Zeta', 6, 'mixed'),
  ('MIXED-07', 'Shared Depot Eta', 7, 'mixed'),
  ('MIXED-08', 'Shared Depot Theta', 8, 'mixed'),
  ('MIXED-09', 'National Fallback Depot', 1, 'mixed'),
  ('MIXED-10', 'Inter-Island Transfer Hub', 2, 'mixed');

-- Places (representative sample — full list has 883 entries from Excel)
INSERT INTO places (code, name, port_id) VALUES
  ('MNL-METRO', 'Metro Manila Area', 1),
  ('MNL-QUEZON', 'Quezon City', 1),
  ('MNL-PASIG', 'Pasig City', 1),
  ('MNL-CALOOCAN', 'Caloocan City', 1),
  ('MNL-MUNTINLUPA', 'Muntinlupa City', 1),
  ('MNL-PARAÑAQUE', 'Parañaque City', 1),
  ('MNL-MARIKINA', 'Marikina City', 1),
  ('MNL-VALENZUELA', 'Valenzuela City', 1),
  ('MNL-BATANGAS', 'Batangas City', 1),
  ('MNL-LAGUNA', 'Laguna Province', 1),
  ('MNL-CAVITE', 'Cavite Province', 1),
  ('MNL-BULACAN', 'Bulacan Province', 1),
  ('MNL-PAMPANGA', 'Pampanga Province', 1),
  ('MNL-RIZAL', 'Rizal Province', 1),
  ('CEB-CEBU-CITY', 'Cebu City', 2),
  ('CEB-MANDAUE', 'Mandaue City', 2),
  ('CEB-LAPU', 'Lapu-Lapu City', 2),
  ('CEB-TALISAY', 'Talisay City, Cebu', 2),
  ('CEB-CONSOLACION', 'Consolacion, Cebu', 2),
  ('CEB-BOHOL', 'Tagbilaran, Bohol', 7),
  ('CEB-DUMAGUETE', 'Dumaguete City', 2),
  ('DVO-DAVAO-CITY', 'Davao City', 3),
  ('DVO-TAGUM', 'Tagum City', 3),
  ('DVO-DIGOS', 'Digos City', 3),
  ('DVO-GEN-SAN', 'General Santos City', 6),
  ('DVO-KORONADAL', 'Koronadal City', 3),
  ('ILO-ILOILO-CITY', 'Iloilo City', 4),
  ('ILO-BACOLOD', 'Bacolod City', 4),
  ('ILO-ROXAS', 'Roxas City', 4),
  ('ILO-KALIBO', 'Kalibo, Aklan', 4),
  ('ZAM-ZAMBOANGA', 'Zamboanga City', 5),
  ('ZAM-PAGADIAN', 'Pagadian City', 5),
  ('ZAM-DIPOLOG', 'Dipolog City', 5),
  ('GES-GENSAN', 'General Santos City', 6),
  ('GES-KORONADAL', 'Koronadal City', 6),
  ('GES-SURIGAO', 'Surigao City', 6),
  ('TAG-TAGBILARAN', 'Tagbilaran City', 7),
  ('TAG-JAGNA', 'Jagna, Bohol', 7),
  ('TAG-TUBIGON', 'Tubigon, Bohol', 7),
  ('CBO-CDO-CITY', 'Cagayan de Oro City', 8),
  ('CBO-ILIGAN', 'Iligan City', 8),
  ('CBO-BUTUAN', 'Butuan City', 8),
  ('CBO-OROQUIETA', 'Oroquieta City', 8),
  ('CBO-OZAMIZ', 'Ozamiz City', 8);

-- Customers (Agreement Parties)
INSERT INTO customers (code, name, accreditation_status, contact_person, contact_email, contact_phone) VALUES
  ('CUST-001', 'ABC Trading Corporation', 'accredited', 'Juan Dela Cruz', 'juan@abctrading.ph', '09171234567'),
  ('CUST-002', 'XYZ Logistics Inc.', 'accredited', 'Maria Santos', 'maria@xyzlogistics.ph', '09181234567'),
  ('CUST-003', 'Pacific Freight Services', 'accredited', 'Pedro Reyes', 'pedro@pacificfreight.ph', '09191234567'),
  ('CUST-004', 'Island Cargo Movers', 'pending', 'Ana Garcia', 'ana@islandcargo.ph', '09201234567'),
  ('CUST-005', 'Mindanao Export Co.', 'accredited', 'Roberto Lim', 'roberto@mindanaoexport.ph', '09211234567'),
  ('CUST-006', 'Visayas Shipping Partners', 'accredited', 'Carmen Tan', 'carmen@visayassp.ph', '09221234567'),
  ('CUST-007', 'Global Container Lines Agent', 'accredited', 'Eduardo Go', 'eduardo@gclagent.ph', '09231234567'),
  ('CUST-008', 'New Ventures Trading', 'pending', 'Lisa Fernandez', 'lisa@newventures.ph', '09241234567');

-- Shippers
INSERT INTO shippers (code, name, customer_id, address) VALUES
  ('SHIP-001', 'ABC Trading Corporation', 1, '123 Ayala Ave, Makati City'),
  ('SHIP-002', 'XYZ Logistics Inc.', 2, '456 Ortigas Center, Pasig City'),
  ('SHIP-003', 'Pacific Freight Services', 3, '789 Roxas Blvd, Manila'),
  ('SHIP-004', 'Davao Fresh Produce Export', 5, '321 Bangoy Street, Davao City'),
  ('SHIP-005', 'Cebu Furniture Exporters', 6, '654 Mandaue Industrial Park, Cebu'),
  ('SHIP-006', 'Independent Shipper - Lopez', NULL, '100 Lopez St, Quezon City');

-- Consignees
INSERT INTO consignees (code, name, address, contact_phone) VALUES
  ('CONS-001', 'Cebu Retail Distributors', 'Mandaue City, Cebu', '0321234567'),
  ('CONS-002', 'Davao Supermarket Chain', 'Davao City', '0821234567'),
  ('CONS-003', 'Manila Import Warehouse', 'Valenzuela City, Metro Manila', '0281234567'),
  ('CONS-004', 'Iloilo Trading House', 'Iloilo City', '0331234567'),
  ('CONS-005', 'Zamboanga Merchants Assoc.', 'Zamboanga City', '0621234567'),
  ('CONS-006', 'GenSan Agri Buyers Coop', 'General Santos City', '0831234567'),
  ('CONS-007', 'CDO Northern Distributors', 'Cagayan de Oro City', '0881234567');

-- Default password for all demo users: password123

INSERT INTO users (username, password_hash, full_name, email, branch_id, department_id, is_admin) VALUES
  ('admin', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'System Administrator', 'admin@shipping.local', 1, 1, 1),
  ('csr.mnl', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'CSR Manila Staff', 'csr.mnl@shipping.local', 1, 1, 0),
  ('csr.ceb', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'CSR Cebu Staff', 'csr.ceb@shipping.local', 2, 1, 0),
  ('disp.mnl', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Dispatching Manila', 'disp.mnl@shipping.local', 1, 2, 0),
  ('disp.ceb', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Dispatching Cebu', 'disp.ceb@shipping.local', 2, 2, 0),
  ('docs.mnl', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Documentation Manila', 'docs.mnl@shipping.local', 1, 3, 0),
  ('docs.ceb', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Documentation Cebu', 'docs.ceb@shipping.local', 2, 3, 0),
  ('ec.ceb', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Equipment Control Cebu', 'ec.ceb@shipping.local', 2, 4, 0),
  ('billing', '$2a$10$zeLbdmS9G/ZU6MBItsrQRepWDtpHoYQJdnQGYjH8auxSAwkU7THiS', 'Billing Officer', 'billing@shipping.local', 1, 5, 0);

-- Roles & Permissions
-- Level: 0=None, 1=View, 2=Edit branch, 3=Edit all
INSERT INTO roles_permissions (department_id, module_name, permission_level) VALUES
  -- CSR: full access to CSR module
  (1, 'CSR', 2),
  (1, 'Dispatching', 1),
  (1, 'Documentation', 1),
  (1, 'Equipment Control', 0),
  (1, 'Billing', 1),
  -- Dispatching
  (2, 'CSR', 1),
  (2, 'Dispatching', 2),
  (2, 'Documentation', 1),
  (2, 'Equipment Control', 0),
  (2, 'Billing', 0),
  -- Documentation
  (3, 'CSR', 1),
  (3, 'Dispatching', 1),
  (3, 'Documentation', 2),
  (3, 'Equipment Control', 1),
  (3, 'Billing', 1),
  -- Equipment Control
  (4, 'CSR', 1),
  (4, 'Dispatching', 1),
  (4, 'Documentation', 1),
  (4, 'Equipment Control', 2),
  (4, 'Billing', 0),
  -- Billing: broad read, edit billing
  (5, 'CSR', 1),
  (5, 'Dispatching', 1),
  (5, 'Documentation', 1),
  (5, 'Equipment Control', 1),
  (5, 'Billing', 3);

-- Reference number sequences for current year
INSERT INTO reference_number_sequences (sequence_type, branch_id, year, last_number, prefix) VALUES
  ('BOOKING', 1, 2026, 0, 'BK-MNL'),
  ('BOOKING', 2, 2026, 0, 'BK-CEB'),
  ('BOOKING', 3, 2026, 0, 'BK-DVO'),
  ('CRO', 1, 2026, 0, 'CRO-MNL'),
  ('CRO', 2, 2026, 0, 'CRO-CEB'),
  ('TDN', 1, 2026, 0, 'TDN-MNL'),
  ('TDN', 2, 2026, 0, 'TDN-CEB'),
  ('BL', 1, 2026, 0, 'BL-MNL'),
  ('BL', 2, 2026, 0, 'BL-CEB'),
  ('DO', 1, 2026, 0, 'DO-MNL'),
  ('DO', 2, 2026, 0, 'DO-CEB'),
  ('EIR', 1, 2026, 0, 'EIR-MNL'),
  ('EIR', 2, 2026, 0, 'EIR-CEB'),
  ('INVOICE', NULL, 2026, 0, 'INV');

-- Sample booking for demonstration
INSERT INTO bookings (
  booking_no, status, origin_branch_id, destination_branch_id,
  customer_id, shipper_id, pol_id, pod_id,
  place_of_acceptance_id, vessel_id, voyage_no,
  container_type, container_qty, transport_service, created_by
) VALUES (
  'BK-MNL-2026-00001', 'draft', 1, 2,
  1, 1, 1, 2,
  1, 1, 'V001N',
  '20GP', 1, 'CY-CY', 2
);
