-- =====================================================
-- INSERT ROLES
-- =====================================================
INSERT INTO roles (id, name, description, created_at) VALUES 
    (gen_random_uuid(), 'admin', 'System Administrator - Full access to all features', NOW()),
    (gen_random_uuid(), 'doctor', 'Doctor - Can view queue, consult patients, add prescriptions', NOW()),
    (gen_random_uuid(), 'nurse', 'Nurse - Can record vitals, call patients', NOW()),
    (gen_random_uuid(), 'receptionist', 'Receptionist - Can register patients, add to queue', NOW()),
    (gen_random_uuid(), 'lab_technician', 'Lab Technician - Can perform lab tests', NOW()),
    (gen_random_uuid(), 'pharmacist', 'Pharmacist - Can dispense medicines', NOW()),
    (gen_random_uuid(), 'cashier', 'Cashier - Can process payments', NOW());

-- =====================================================
-- INSERT DEPARTMENTS
-- =====================================================
INSERT INTO departments (id, name, code, description, token_prefix, current_token_number, reset_daily, average_service_time, max_concurrent, is_active, created_at) VALUES 
    (gen_random_uuid(), 'Outpatient Department', 'OPD', 'General OPD Consultation', 'OPD', 0, true, 15, 3, true, NOW()),
    (gen_random_uuid(), 'Emergency', 'ER', 'Emergency Department', 'ER', 0, true, 10, 5, true, NOW()),
    (gen_random_uuid(), 'Cardiology', 'CARD', 'Heart Specialist', 'CARD', 0, true, 20, 2, true, NOW()),
    (gen_random_uuid(), 'Pediatrics', 'PED', 'Child Specialist', 'PED', 0, true, 15, 2, true, NOW()),
    (gen_random_uuid(), 'Orthopedics', 'ORTHO', 'Bone and Joint Specialist', 'ORTHO', 0, true, 20, 2, true, NOW()),
    (gen_random_uuid(), 'Gynecology', 'GYN', 'Women Health Specialist', 'GYN', 0, true, 20, 2, true, NOW()),
    (gen_random_uuid(), 'Laboratory', 'LAB', 'Pathology Lab', 'LAB', 0, true, 30, 5, true, NOW()),
    (gen_random_uuid(), 'Radiology', 'XRAY', 'X-Ray and Imaging', 'XRAY', 0, true, 20, 3, true, NOW()),
    (gen_random_uuid(), 'Pharmacy', 'PHARM', 'Medicine Dispensary', 'PHARM', 0, true, 10, 3, true, NOW()),
    (gen_random_uuid(), 'Dental', 'DENT', 'Dental Care', 'DENT', 0, true, 30, 2, true, NOW()),
    (gen_random_uuid(), 'Dermatology', 'DERM', 'Skin Specialist', 'DERM', 0, true, 20, 2, true, NOW()),
    (gen_random_uuid(), 'ENT', 'ENT', 'Ear Nose Throat', 'ENT', 0, true, 15, 2, true, NOW()),
    (gen_random_uuid(), 'Ophthalmology', 'OPHTH', 'Eye Care', 'OPHTH', 0, true, 20, 2, true, NOW()),
    (gen_random_uuid(), 'Physiotherapy', 'PHYSIO', 'Physical Therapy', 'PHYSIO', 0, true, 30, 2, true, NOW());

-- =====================================================
-- CREATE DEFAULT ADMIN USER (Password: Admin@123)
-- =====================================================
-- INSERT INTO users (
--     id, 
--     full_name, 
--     email, 
--     phone, 
--     password_hash, 
--     role_id, 
--     department_id, 
--     employee_id, 
--     is_active, 
--     is_available,
--     created_at
-- ) VALUES (
--     gen_random_uuid(),
--     'System Administrator',
--     'admin@gmail.com',
--     '9999999999',
--     '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYwZJYjEa7Pe',
--     (SELECT id FROM roles WHERE name = 'admin'),
--     (SELECT id FROM departments WHERE code = 'OPD' LIMIT 1),
--     'ADMIN001',
--     true,
--     true,
--     NOW()
-- );

-- =====================================================
-- CREATE SAMPLE DOCTOR USER
-- =====================================================
-- INSERT INTO users (
--     id, 
--     full_name, 
--     email, 
--     phone, 
--     password_hash, 
--     role_id, 
--     department_id, 
--     employee_id, 
--     designation, 
--     specialization, 
--     qualifications, 
--     is_active, 
--     is_available,
--     created_at
-- ) VALUES (
--     gen_random_uuid(),
--     'Dr. Rajesh Kumar',
--     'dr.rajesh@gangahospital.com',
--     '9876543210',
--     '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYwZJYjEa7Pe',
--     (SELECT id FROM roles WHERE name = 'doctor'),
--     (SELECT id FROM departments WHERE code = 'CARD' LIMIT 1),
--     'DOC001',
--     'Senior Consultant',
--     'Cardiology',
--     '["MBBS", "MD", "DM"]',
--     true,
--     true,
--     NOW()
-- );

-- =====================================================
-- CREATE SAMPLE NURSE USER
-- =====================================================
-- INSERT INTO users (
--     id, 
--     full_name, 
--     email, 
--     phone, 
--     password_hash, 
--     role_id, 
--     department_id, 
--     employee_id, 
--     designation, 
--     is_active, 
--     is_available,
--     created_at
-- ) VALUES (
--     gen_random_uuid(),
--     'Sister Mary Jones',
--     'nurse.mary@gangahospital.com',
--     '9876543211',
--     '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYwZJYjEa7Pe',
--     (SELECT id FROM roles WHERE name = 'nurse'),
--     (SELECT id FROM departments WHERE code = 'CARD' LIMIT 1),
--     'NURSE001',
--     'Head Nurse',
--     true,
--     true,
--     NOW()
-- );

-- =====================================================
-- CREATE SAMPLE RECEPTIONIST USER
-- =====================================================
-- INSERT INTO users (
--     id, 
--     full_name, 
--     email, 
--     phone, 
--     password_hash, 
--     role_id, 
--     department_id, 
--     employee_id, 
--     designation, 
--     is_active, 
--     is_available,
--     created_at
-- ) VALUES (
--     gen_random_uuid(),
--     'Priya Sharma',
--     'reception@gangahospital.com',
--     '9876543212',
--     '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/X4.VTtYwZJYjEa7Pe',
--     (SELECT id FROM roles WHERE name = 'receptionist'),
--     (SELECT id FROM departments WHERE code = 'OPD' LIMIT 1),
--     'REC001',
--     'Senior Receptionist',
--     true,
--     true,
--     NOW()
-- );