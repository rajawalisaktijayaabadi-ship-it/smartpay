-- ==============================================================================
-- SMARTPAY ENTERPRISE: RBAC, PERMISSION MATRIX & AUDIT LOGGING SCHEMA & RLS
-- Migration: 20260822_rbac_and_audit_system.sql
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. System Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  hierarchy_level INT NOT NULL DEFAULT 10,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Granular Permissions Table
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(100) UNIQUE NOT NULL,
  resource VARCHAR(50) NOT NULL,
  action VARCHAR(50) NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  is_dangerous BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Role Permissions Mapping
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

-- 5. User Roles Mapping (Multi-Role Capable)
CREATE TABLE IF NOT EXISTS user_roles (
  user_id UUID NOT NULL,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

-- 6. Direct User Permissions (Exceptions / Overrides)
CREATE TABLE IF NOT EXISTS user_permissions (
  user_id UUID NOT NULL,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  is_granted BOOLEAN NOT NULL DEFAULT true,
  granted_by UUID,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, permission_id)
);

-- 7. Role Assignment Audit History
CREATE TABLE IF NOT EXISTS role_assignment_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  assigned_role VARCHAR(50) NOT NULL,
  previous_role VARCHAR(50),
  actor_user_id UUID NOT NULL,
  actor_email VARCHAR(255),
  reason TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Centralized Immutable Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_user_id UUID NOT NULL,
  actor_email VARCHAR(255),
  actor_role VARCHAR(50) NOT NULL,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  resource_id VARCHAR(100),
  status VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'FAILURE', 'DENIED')),
  ip_address VARCHAR(45),
  user_agent TEXT,
  request_id VARCHAR(64) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Security Events & Incidents Table (Operational Workflow)
CREATE TABLE IF NOT EXISTS security_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'IGNORED')),
  user_id UUID,
  actor_email VARCHAR(255),
  actor_role VARCHAR(50),
  ip_address VARCHAR(45),
  user_agent TEXT,
  request_id VARCHAR(64),
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID
);

-- ==============================================================================
-- INDEXES FOR MAXIMUM QUERY PERFORMANCE & AUDIT SEARCH
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_perm_id ON role_permissions(permission_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_request_id ON audit_logs(request_id);

CREATE INDEX IF NOT EXISTS idx_security_events_user_id ON security_events(user_id);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON security_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_status ON security_events(status);
CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events(created_at DESC);

-- ==============================================================================
-- HELPER FUNCTIONS (SECURITY DEFINER WITH STRICT SEARCH_PATH)
-- ==============================================================================

-- Helper: Check if a user has a specific role key
CREATE OR REPLACE FUNCTION public.has_role(check_user_id UUID, check_role_key VARCHAR)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = check_user_id AND r.key = check_role_key
  );
$$;

-- Helper: Check if a user has a specific permission key
CREATE OR REPLACE FUNCTION public.has_permission(check_user_id UUID, check_perm_key VARCHAR)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
  SELECT (
    -- Super Admin has universal access
    public.has_role(check_user_id, 'SUPER_ADMIN')
    OR EXISTS (
      SELECT 1
      FROM user_roles ur
      JOIN role_permissions rp ON rp.role_id = ur.role_id
      JOIN permissions p ON p.id = rp.permission_id
      WHERE ur.user_id = check_user_id AND p.key = check_perm_key
    )
    OR EXISTS (
      SELECT 1
      FROM user_permissions up
      JOIN permissions p ON p.id = up.permission_id
      WHERE up.user_id = check_user_id AND p.key = check_perm_key AND up.is_granted = true
    )
  );
$$;

-- Helper: Check if user is an Admin or Super Admin
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
  SELECT public.has_role(check_user_id, 'SUPER_ADMIN') OR public.has_role(check_user_id, 'ADMIN');
$$;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignment_history ENABLE ROW LEVEL SECURITY;

-- 1. Roles Table RLS
CREATE POLICY "Roles are readable by authenticated users"
  ON roles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Roles can only be modified by Super Admins"
  ON roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'SUPER_ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'SUPER_ADMIN'));

-- 2. Permissions Table RLS
CREATE POLICY "Permissions are viewable by staff and admins"
  ON permissions FOR SELECT
  TO authenticated
  USING (
    public.is_admin(auth.uid()) 
    OR public.has_role(auth.uid(), 'AUDITOR')
  );

-- 3. User Roles Table RLS
CREATE POLICY "Users can read their own assigned roles"
  ON user_roles FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin(auth.uid())
    OR public.has_role(auth.uid(), 'AUDITOR')
  );

CREATE POLICY "Only Super Admins and authorized Admins can assign roles"
  ON user_roles FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'roles.assign')
    AND auth.uid() <> user_id -- Prevent self-privilege escalation
  );

CREATE POLICY "Only Super Admins and authorized Admins can revoke roles"
  ON user_roles FOR DELETE
  TO authenticated
  USING (
    public.has_permission(auth.uid(), 'roles.assign')
    AND auth.uid() <> user_id -- Prevent self-privilege modification
  );

-- 4. Audit Logs Table RLS (IMMUTABLE: No UPDATE or DELETE policies)
CREATE POLICY "Audit logs can be read only by authorized auditors and admins"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (
    public.has_permission(auth.uid(), 'audit.read')
  );

CREATE POLICY "Audit logs can be inserted by authenticated services"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 5. Security Events Table RLS
CREATE POLICY "Security events can be read by security officers and admins"
  ON security_events FOR SELECT
  TO authenticated
  USING (
    public.has_permission(auth.uid(), 'security.events.read')
  );

CREATE POLICY "Security events can be updated by authorized security officers"
  ON security_events FOR UPDATE
  TO authenticated
  USING (
    public.has_permission(auth.uid(), 'security.events.manage')
  );

-- No DELETE policy on audit_logs or security_events to guarantee audit immutability!
