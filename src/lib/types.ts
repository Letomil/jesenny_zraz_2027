export type Status = 'navrh' | 'dohodnute' | 'zaplatene' | 'zrusene';
export type RegStatus = 'nova' | 'potvrdena' | 'zrusena';
export type TaskStatus = 'todo' | 'doing' | 'done';

interface Audit {
  created_at?: string;
  updated_at?: string;
  updated_by?: string | null;
}

export interface Organizer {
  email: string;
  name: string;
  phone: string | null;
  is_admin: boolean;
}

export interface EventSettings {
  id: number;
  name: string;
  club_name: string | null;
  date_from: string | null;
  date_to: string | null;
  place: string | null;
  intro: string | null;
  contact: string | null;
  fee_per_person: number | null;
  iban: string | null;
  payment_note: string | null;
  registration_open: boolean;
  avg_speed_kmh: number;
  base_lat: number | null;
  base_lng: number | null;
  day_limit_hours: number;
}

export interface Day extends Audit {
  id: string;
  date: string;
  title: string | null;
}

export interface Attraction extends Audit {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  lat: number | null;
  lng: number | null;
  address: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  price: number | null;
  deposit: number | null;
  /** odhadovaný čas na mieste v minútach */
  visit_minutes: number | null;
  /** vstupné na osobu; `price` je cena celkom pre celý zraz */
  entry_fee: number | null;
  status: Status;
  responsible: string | null;
  notes: string | null;
}

export interface Stop {
  name: string;
  lat: number;
  lng: number;
  attraction_id?: string | null;
  /** štart alebo cieľ na základni zrazu */
  base?: 'start' | 'end';
}

export interface Route extends Audit {
  id: string;
  day_id: string | null;
  name: string;
  color: string | null;
  stops: Stop[];
  geometry: [number, number][] | null;
  distance_km: number | null;
  routed: boolean;
  /** víťaz na deň day_id; len taký môže byť is_public */
  selected: boolean;
  is_public: boolean;
  notes: string | null;
}

export interface ProgramItem extends Audit {
  id: string;
  day_id: string;
  start_time: string | null;
  end_time: string | null;
  title: string;
  description: string | null;
  attraction_id: string | null;
  route_id: string | null;
  responsible: string | null;
  is_public: boolean;
}

export interface Accommodation extends Audit {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  price_per_night: number | null;
  status: Status;
  notes: string | null;
}

export interface Room extends Audit {
  id: string;
  accommodation_id: string;
  name: string;
  beds: number;
  notes: string | null;
}

export interface Registration extends Audit {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  persons: number;
  companions: string | null;
  roommate_wish: string | null;
  arrival_date: string | null;
  departure_date: string | null;
  meals: string | null;
  tshirt_sizes: string | null;
  note: string | null;
  status: RegStatus;
  fee: number | null;
  paid_amount: number;
  room_id: string | null;
  token: string;
  bag_given: boolean;
  arrived: boolean;
  source: string;
  internal_note: string | null;
}

export interface Task extends Audit {
  id: string;
  title: string;
  description: string | null;
  assignee: string | null;
  due_date: string | null;
  status: TaskStatus;
  attraction_id: string | null;
}
