CREATE TABLE IF NOT EXISTS public.app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  first_name text NOT NULL DEFAULT '', last_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'normal' CHECK (role IN ('normal','premium','admin')),
  university text, department text, avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.auth_sessions (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON public.auth_sessions(user_id);
CREATE TABLE IF NOT EXISTS public.auth_tokens (
  token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verify','reset')),
  expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  key_hash text PRIMARY KEY, attempts integer NOT NULL DEFAULT 1, window_start timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.session_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_start timestamptz, session_end timestamptz, cooldown_until timestamptz,
  total_time_today integer NOT NULL DEFAULT 0 CHECK (total_time_today >= 0), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.simulation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(), ended_at timestamptz, duration_minutes integer CHECK (duration_minutes >= 0),
  robot_used text, last_heartbeat_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS simulation_sessions_user_idx ON public.simulation_sessions(user_id, started_at DESC);
CREATE TABLE IF NOT EXISTS public.tutorial_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutorial_number integer NOT NULL CHECK (tutorial_number BETWEEN 1 AND 10),
  started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
  score integer CHECK (score BETWEEN 0 AND 100), answers jsonb, time_spent_minutes integer,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, tutorial_number)
);
CREATE TABLE IF NOT EXISTS public.robot_designs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100), description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  dh_parameters jsonb NOT NULL DEFAULT '[]', benchmark_results jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS robot_designs_user_idx ON public.robot_designs(user_id);
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount_bdt integer NOT NULL CHECK (amount_bdt >= 0), premium_amount_bdt integer NOT NULL DEFAULT 300 CHECK (premium_amount_bdt >= 0),
  coffee_amount_bdt integer NOT NULL DEFAULT 0 CHECK (coffee_amount_bdt >= 0), bkash_number text NOT NULL, transaction_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason text, plan text NOT NULL DEFAULT 'student', submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz, reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK (amount_bdt = premium_amount_bdt + coffee_amount_bdt)
);
CREATE UNIQUE INDEX IF NOT EXISTS payments_transaction_idx ON public.payments(lower(transaction_id));
CREATE UNIQUE INDEX IF NOT EXISTS payments_pending_user_idx ON public.payments(user_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS payments_user_idx ON public.payments(user_id);
CREATE TABLE IF NOT EXISTS public.memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'student', started_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true, payment_reference uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK (expires_at > started_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS memberships_active_user_idx ON public.memberships(user_id) WHERE is_active;
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5), text text CHECK (length(text) <= 1000),
  is_verified boolean NOT NULL DEFAULT true, is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(name) <= 100), email text NOT NULL CHECK (length(email) <= 254),
  message text NOT NULL CHECK (length(message) BETWEEN 10 AND 2000), category text NOT NULL CHECK (category IN ('bug','feature','general')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS feedback_rate_idx ON public.feedback(email, created_at);
CREATE TABLE IF NOT EXISTS public.test_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutorial_number integer NOT NULL CHECK (tutorial_number BETWEEN 1 AND 10), answers jsonb,
  score integer CHECK (score BETWEEN 0 AND 100), submitted_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS test_submissions_user_idx ON public.test_submissions(user_id);
