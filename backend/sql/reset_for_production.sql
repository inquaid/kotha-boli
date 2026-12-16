-- Kotha Boli: wipe ALL demo / test data before going live. KEEPS ONLY the admin account.
--
-- DESTRUCTIVE. Run once, manually, BEFORE opening registration to real users:
--   docker compose exec -T postgres psql -U kothaboli -d kothaboli < backend/sql/reset_for_production.sql
--
-- Removes: karim, halima, therapist, every test registration (e.g. rafi_test),
-- all test payment requests, session ledger, entitlements of removed users,
-- and the old fake seed reviews (rev-01..rev-03) plus any test reviews.
-- Keeps:   the user whose username is 'admin' (create it with create_admin.sql first).

BEGIN;

DELETE FROM sessionconsumption
 WHERE user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM patientwordplan
 WHERE patient_user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM patientspeechscan
 WHERE patient_user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM therapistrule;

DELETE FROM passwordresetrequest
 WHERE user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM paymentrequest
 WHERE user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM entitlement
 WHERE user_id IN (SELECT id FROM "user" WHERE username <> 'admin');

DELETE FROM review;

DELETE FROM "user" WHERE username <> 'admin';

COMMIT;

-- Sanity check: should return exactly one row, 'admin'.
SELECT username, role, approval_status FROM "user";
