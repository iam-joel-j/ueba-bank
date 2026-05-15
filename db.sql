-- ============================================================
-- BankGuard AI — MySQL Database Schema + Seed Data
-- File: database/schema.sql
-- Run: mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS bankguard_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bankguard_db;

-- ─── USERS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    full_name     VARCHAR(100) NOT NULL,
    role          VARCHAR(80)  NOT NULL,
    department    VARCHAR(50)  NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    blocked       BOOLEAN      DEFAULT FALSE,
    risk_score    INT          DEFAULT 0,
    last_login    DATETIME,
    created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_risk (risk_score),
    INDEX idx_users_dept (department)
);

-- ─── ACTIVITY LOGS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_logs (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    action_type  ENUM('LOGIN','LOGOUT','QUERY','DOWNLOAD','UPLOAD','DELETE','EXPORT','VIEW','MODIFY','FAILED_LOGIN') NOT NULL,
    resource     VARCHAR(200) NOT NULL,
    ip_address   VARCHAR(45)  NOT NULL,
    session_id   VARCHAR(100),
    device_info  VARCHAR(200),
    geo_location VARCHAR(100),
    flagged      BOOLEAN      DEFAULT FALSE,
    timestamp    DATETIME     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_logs_user    (user_id),
    INDEX idx_logs_ts      (timestamp),
    INDEX idx_logs_flagged (flagged)
);

-- ─── TRANSACTIONS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id       BIGINT         NOT NULL,
    tx_reference  VARCHAR(50)    NOT NULL UNIQUE,
    amount        DECIMAL(18,2)  NOT NULL,
    currency      VARCHAR(3)     DEFAULT 'INR',
    type          ENUM('DEBIT','CREDIT','TRANSFER','REVERSAL') NOT NULL,
    beneficiary   VARCHAR(150),
    beneficiary_account VARCHAR(30),
    channel       ENUM('NEFT','RTGS','IMPS','UPI','INTERNAL') NOT NULL,
    flagged       BOOLEAN        DEFAULT FALSE,
    risk_score    INT            DEFAULT 0,
    ml_flags      JSON,
    timestamp     DATETIME       DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_tx_user     (user_id),
    INDEX idx_tx_amount   (amount),
    INDEX idx_tx_flagged  (flagged),
    INDEX idx_tx_ts       (timestamp)
);

-- ─── ALERTS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    alert_type   ENUM('CRITICAL','HIGH','MEDIUM','LOW') NOT NULL,
    category     ENUM('HONEYTOKEN','BULK_DOWNLOAD','OFF_HOURS','ABNORMAL_TX','AUTH_FAILURE','GEO_ANOMALY','PRIVILEGE_ABUSE','OTHER') NOT NULL,
    message      VARCHAR(255) NOT NULL,
    description  TEXT,
    resolved     BOOLEAN      DEFAULT FALSE,
    resolved_by  BIGINT,
    resolved_at  DATETIME,
    created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_alerts_type     (alert_type),
    INDEX idx_alerts_resolved (resolved),
    INDEX idx_alerts_ts       (created_at)
);

-- ─── RISK SCORES ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS risk_scores (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT  NOT NULL,
    score           INT     NOT NULL,
    risk_level      ENUM('LOW','MEDIUM','HIGH','CRITICAL') NOT NULL,
    anomaly_detected BOOLEAN DEFAULT FALSE,
    ml_flags        JSON,
    isolation_score DECIMAL(8,4),
    computed_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_risk_user (user_id),
    INDEX idx_risk_ts   (computed_at)
);

-- ─── HONEYTOKENS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS honeytokens (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    token_id        VARCHAR(50) NOT NULL UNIQUE,
    resource_name   VARCHAR(200) NOT NULL,
    type            ENUM('CUSTOMER_RECORD','LOAN_AGREEMENT','ENCRYPTION_KEY','AUDIT_TOKEN','CONFIG_FILE','CREDENTIAL') NOT NULL,
    description     TEXT,
    triggered       BOOLEAN     DEFAULT FALSE,
    accessed_by     BIGINT,
    access_timestamp DATETIME,
    planted_at      DATETIME    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (accessed_by) REFERENCES users(id),
    INDEX idx_ht_triggered (triggered)
);

-- ─── AUDIT TRAIL ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_trail (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id     BIGINT       NOT NULL,
    action       VARCHAR(100) NOT NULL,
    target_type  VARCHAR(50),
    target_id    BIGINT,
    details      JSON,
    ip_address   VARCHAR(45),
    created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_id) REFERENCES users(id)
);

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO users (username, full_name, role, department, email, password_hash, risk_score, last_login) VALUES
('arjun.sharma',  'Arjun Sharma',  'Senior Risk Analyst',   'Risk',       'arjun.sharma@bankguard.in',  '$2a$12$hash1', 12,  NOW() - INTERVAL 2 HOUR),
('priya.nair',    'Priya Nair',    'Database Administrator', 'IT',         'priya.nair@bankguard.in',    '$2a$12$hash2', 45,  NOW() - INTERVAL 1 HOUR),
('karan.mehta',   'Karan Mehta',   'Branch Manager',         'Operations', 'karan.mehta@bankguard.in',   '$2a$12$hash3', 28,  NOW() - INTERVAL 3 HOUR),
('deepa.iyer',    'Deepa Iyer',    'Treasury Analyst',       'Finance',    'deepa.iyer@bankguard.in',    '$2a$12$hash4', 67,  NOW() - INTERVAL 30 MINUTE),
('rahul.verma',   'Rahul Verma',   'Compliance Officer',     'Legal',      'rahul.verma@bankguard.in',   '$2a$12$hash5', 19,  NOW() - INTERVAL 4 HOUR),
('sneha.pillai',  'Sneha Pillai',  'IT Support Engineer',    'IT',         'sneha.pillai@bankguard.in',  '$2a$12$hash6', 82,  NOW() - INTERVAL 5 MINUTE),
('aditya.bose',   'Aditya Bose',   'Loan Officer',           'Retail',     'aditya.bose@bankguard.in',   '$2a$12$hash7', 34,  NOW() - INTERVAL 6 HOUR),
('meera.reddy',   'Meera Reddy',   'Internal Auditor',       'Audit',      'meera.reddy@bankguard.in',   '$2a$12$hash8', 56,  NOW() - INTERVAL 45 MINUTE);

INSERT INTO honeytokens (token_id, resource_name, type, description, triggered, accessed_by, access_timestamp) VALUES
('TK-PHANTOM-001', 'CUSTOMER_MASTER_BACKUP_2024.csv', 'CUSTOMER_RECORD',  'Fake customer PII dump with 50K records', TRUE,  6, NOW() - INTERVAL 4 HOUR),
('TK-LOAN-SYN-04', 'NPA_WRITEOFF_APPROVAL_2024.pdf',  'LOAN_AGREEMENT',   'Synthetic NPA writeoff document',         FALSE, NULL, NULL),
('TK-VAULT-KEY-07','VAULT_MASTER_KEY_PROD.pem',        'ENCRYPTION_KEY',   'Fake HSM private key file',               FALSE, NULL, NULL),
('TK-AUDIT-ACC-09','AUDIT_BYPASS_TOKEN_DEC24.txt',     'AUDIT_TOKEN',      'Synthetic audit trail bypass credential', TRUE,  4, NOW() - INTERVAL 8 HOUR),
('TK-MASTER-CFG-02','DB_CONFIG_PROD_OVERRIDE.xml',     'CONFIG_FILE',      'Fake production DB config override',      FALSE, NULL, NULL);

INSERT INTO alerts (user_id, alert_type, category, message, description) VALUES
(6, 'CRITICAL', 'HONEYTOKEN',    'HONEYTOKEN ACCESSED: TK-PHANTOM-001',           'User Sneha Pillai accessed fake customer database record TK-PHANTOM-001 at 02:17 AM'),
(4, 'CRITICAL', 'HONEYTOKEN',    'HONEYTOKEN ACCESSED: TK-AUDIT-ACC-09',          'User Deepa Iyer accessed audit bypass token at 11:52 PM'),
(2, 'HIGH',     'BULK_DOWNLOAD', 'Bulk data download: 42,000 records in 3 mins',  'Priya Nair exported 42,000 CUSTOMER_MASTER records via DB admin tool'),
(4, 'HIGH',     'OFF_HOURS',     'Off-hours admin login detected',                 'Deepa Iyer logged into treasury system at 02:34 AM from unrecognized device MAC:AA:BB:CC:DD'),
(3, 'HIGH',     'ABNORMAL_TX',   'Abnormal high-value transaction: ₹94,75,000',   'Transaction 18× above Karan Mehtas 90-day baseline of ₹5.1L'),
(7, 'MEDIUM',   'AUTH_FAILURE',  '7 consecutive authentication failures',          'Aditya Bose: 7 failed logins from 192.168.1.44 between 14:30–14:34'),
(1, 'MEDIUM',   'GEO_ANOMALY',   'Login from Singapore — geo anomaly',             'Arjun Sharma logged in from Singapore (1IP: 202.x.x.x); usual location Chennai'),
(8, 'MEDIUM',   'PRIVILEGE_ABUSE','CUSTOMER_MASTER accessed 230× in 1 hour',      'Meera Reddy executed 230 SELECT queries on CUSTOMER_MASTER between 10:00–11:00');

INSERT INTO transactions (user_id, tx_reference, amount, type, beneficiary, channel, flagged, risk_score) VALUES
(3, 'TXN-2025-001', 9475000.00, 'TRANSFER', 'Unknown Corp Ltd',      'RTGS',     TRUE,  88),
(4, 'TXN-2025-002', 4200000.00, 'TRANSFER', 'External Account 9874', 'NEFT',     TRUE,  74),
(2, 'TXN-2025-003',   85000.00, 'DEBIT',    'Vendor Payment',        'IMPS',     FALSE, 12),
(1, 'TXN-2025-004',  120000.00, 'CREDIT',   'Loan Disbursement',     'INTERNAL', FALSE,  8),
(6, 'TXN-2025-005', 1850000.00, 'TRANSFER', 'Personal Account',      'UPI',      TRUE,  65),
(5, 'TXN-2025-006',   42000.00, 'DEBIT',    'Regulatory Fee',        'NEFT',     FALSE,  5);
