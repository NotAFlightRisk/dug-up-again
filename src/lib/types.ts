export type Kind = 'opening' | 'follow_up' | 'other' | 'road';
export type Type = 'water' | 'gas' | 'power' | 'telecoms' | 'other' | 'roads';
export type Category = 'emergency' | 'urgent' | 'major' | 'standard' | 'minor';

/** One permit's work, as the pipeline writes it. Dates are days since 1 July 2020 */
export type RawWork = [
  permit: string,
  recorded: string,
  firm: string | null,
  type: Type,
  kind: Kind,
  category: Category,
  activity: string,
  surface: string | null,
  traffic: string | null,
  started: number,
  ended: number,
  plannedStart: number | null,
  plannedEnd: number | null,
  allowed: number | null,
  longer: 0 | 1,
  late: 0 | 1,
  back: string | null,
  after: string | null,
  x: number | null,
  y: number | null
];

export type RawStreet = {
  usrn: number;
  name: string;
  place: string;
  slug: string;
  council: [name: string | null, slug: string | null];
  metres: number | null;
  line: string | null;
  openings: number;
  works: RawWork[];
  bans: [since: number, until: number, extent: string, surface: string | null][] | null;
  sections:
    | [usrn: number, name: string, place: string, slug: string, works: number, apart: number][]
    | null;
};

export type Counts = [works: number, judged: number, longer: number, late: number];
export type StreetRow = [
  usrn: number,
  name: string,
  place: string,
  council: string,
  metres: number,
  works: number
];
export type CompanyRow = [name: string, type: Type, ...counts: Counts];
export type CouncilRow = [name: string, slug: string, streets: number, ...counts: Counts];
export type Filtered<Row> = Record<string, Record<string, Row[]>>;

export type Meta = {
  month: string;
  usrns: string;
  postcodes: string;
  works: number;
  streets: number;
  recorded: number;
  followed: number;
  banned: number;
  judged: number;
  longer: number;
  late: number;
  years: string[];
  councils: [name: string, slug: string][];
  companies: [name: string, slug: string, type: Type][];
};

export type CouncilPage = {
  name: string;
  official: string;
  totals: Filtered<[streets: number, ...counts: Counts]>;
  companies: Record<string, CompanyRow[]>;
  streets: Filtered<StreetRow>;
  banned: [year: number, works: number][];
  next: [name: string, slug: string][];
  before: [name: string, slug: string][];
};

export type CompanyPage = {
  name: string;
  type: Type;
  formerly: string[];
  years: [year: string, ...counts: Counts][];
  councils: Record<string, [name: string, slug: string, ...counts: Counts][]>;
  streets: StreetRow[];
};
