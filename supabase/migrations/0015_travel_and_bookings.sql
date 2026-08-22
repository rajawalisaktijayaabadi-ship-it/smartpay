-- ============================================================================
-- 0015_travel_and_bookings.sql
-- Travel Tech Engine: Flight & Train Reservations, PNR and Passenger Manifest
-- ============================================================================

-- Travel Search History & Cache Logs
CREATE TABLE IF NOT EXISTS public.travel_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  travel_type VARCHAR(50) NOT NULL, -- FLIGHT, TRAIN, HOTEL, FERRY
  origin VARCHAR(50) NOT NULL,
  destination VARCHAR(50) NOT NULL,
  departure_date DATE NOT NULL,
  return_date DATE,
  passenger_count INT NOT NULL DEFAULT 1,
  cabin_class VARCHAR(50) DEFAULT 'ECONOMY',
  search_parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Flight Bookings (GDS / Aggregator Integration)
CREATE TABLE IF NOT EXISTS public.flight_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
  pnr VARCHAR(50) NOT NULL, -- Passenger Name Record from Airline
  airline_code VARCHAR(10) NOT NULL, -- GA, QG, JT, ID, SJ, QZ
  airline_name VARCHAR(100) NOT NULL,
  flight_number VARCHAR(50) NOT NULL,
  origin_airport VARCHAR(10) NOT NULL, -- CGK, DPS, SUB, KNO
  destination_airport VARCHAR(10) NOT NULL,
  departure_at TIMESTAMPTZ NOT NULL,
  arrival_at TIMESTAMPTZ NOT NULL,
  cabin_class VARCHAR(50) NOT NULL DEFAULT 'ECONOMY',
  status public.order_status NOT NULL DEFAULT 'pending',
  fare NUMERIC(18, 4) NOT NULL,
  tax NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  total NUMERIC(18, 4) NOT NULL,
  provider_reference VARCHAR(100),
  booking_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Train Bookings (KAI Official Reservation Engine)
CREATE TABLE IF NOT EXISTS public.train_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
  booking_code VARCHAR(50) NOT NULL, -- Kode Booking KAI
  train_code VARCHAR(50) NOT NULL,
  train_name VARCHAR(100) NOT NULL,
  wagon_class VARCHAR(50) NOT NULL, -- EKSEKUTIF, BISNIS, EKONOMI, LUXURY
  origin_station VARCHAR(20) NOT NULL, -- GMR, PSE, SGU, BD, YK
  destination_station VARCHAR(20) NOT NULL,
  departure_at TIMESTAMPTZ NOT NULL,
  arrival_at TIMESTAMPTZ NOT NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  fare NUMERIC(18, 4) NOT NULL,
  fee NUMERIC(18, 4) NOT NULL DEFAULT 0.0000,
  total NUMERIC(18, 4) NOT NULL,
  provider_reference VARCHAR(100),
  booking_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Passenger Manifest Records
CREATE TABLE IF NOT EXISTS public.passengers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_type VARCHAR(50) NOT NULL, -- FLIGHT, TRAIN, HOTEL
  booking_id UUID NOT NULL, -- references flight_bookings / train_bookings
  passenger_type VARCHAR(20) NOT NULL DEFAULT 'ADULT', -- ADULT, CHILD, INFANT
  title VARCHAR(10) NOT NULL, -- MR, MRS, MS, MSTR, MISS
  full_name VARCHAR(255) NOT NULL,
  birth_date DATE NOT NULL,
  gender VARCHAR(20) NOT NULL,
  identity_type VARCHAR(20) NOT NULL DEFAULT 'KTP', -- KTP, PASSPORT, KIA
  identity_number VARCHAR(50) NOT NULL,
  nationality VARCHAR(100) NOT NULL DEFAULT 'ID',
  seat_number VARCHAR(20),
  baggage_allowance VARCHAR(50),
  ticket_number VARCHAR(100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_flight_bookings_pnr ON public.flight_bookings(pnr);
CREATE INDEX IF NOT EXISTS idx_flight_bookings_order ON public.flight_bookings(order_id);
CREATE INDEX IF NOT EXISTS idx_train_bookings_code ON public.train_bookings(booking_code);
CREATE INDEX IF NOT EXISTS idx_train_bookings_order ON public.train_bookings(order_id);
CREATE INDEX IF NOT EXISTS idx_passengers_booking ON public.passengers(booking_type, booking_id);

CREATE TRIGGER trg_flight_bookings_updated_at
BEFORE UPDATE ON public.flight_bookings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_train_bookings_updated_at
BEFORE UPDATE ON public.train_bookings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_passengers_updated_at
BEFORE UPDATE ON public.passengers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
