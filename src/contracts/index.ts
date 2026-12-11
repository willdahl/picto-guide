export type PhotoCategory = 'boarding_point' | 'landmark' | 'entrance';
export type PhotoStatus = 'active' | 'flagged' | 'removed';

export interface Stop {
  id: string;
  agency: string;
  sourceStopId: string;
  name: string;
  latitude: number;
  longitude: number;
  routeId: string;
  headsign: string;
  directionLabel: string;
  locality: string;
  sequence: number;
  verified: boolean;
}

export interface Photo {
  id: string;
  stopId: string;
  storagePath: string;
  url: string;
  caption: string;
  category: PhotoCategory;
  routeId?: string;
  headsign?: string;
  contributorId: string;
  contributorName: string;
  uploadedAt: string;
  capturedAt?: string;
  status: PhotoStatus;
  isPlaceholder: boolean;
}

export interface Contributor { id: string; displayName: string }
export interface UploadPhotoInput {
  stopId: string;
  file: File;
  caption: string;
  category: PhotoCategory;
  capturedAt?: string;
}
export interface UpdatePhotoInput {
  caption?: string;
  category?: PhotoCategory;
  capturedAt?: string;
}
export interface StopRepository {
  mode: 'demo' | 'supabase';
  searchStops(query?: string, routeId?: string): Promise<Stop[]>;
  getStop(id: string): Promise<Stop | null>;
  listPhotos(stopId?: string): Promise<Photo[]>;
  getContributor(): Promise<Contributor | null>;
  signIn(displayName: string): Promise<Contributor>;
  uploadPhoto(input: UploadPhotoInput): Promise<Photo>;
  updatePhoto(id: string, input: UpdatePhotoInput): Promise<Photo>;
  removePhoto(id: string): Promise<void>;
  flagPhoto(id: string): Promise<void>;
}

export interface Coordinates { latitude: number; longitude: number }
export interface JourneyLocation extends Coordinates {
  name: string;
  matchedStopId?: string;
  matchStatus: 'confirmed' | 'unmatched' | 'ambiguous';
}
export interface JourneyStep {
  id: string;
  kind: 'walk' | 'transit';
  instruction: string;
  routeLabel?: string;
  headsign?: string;
  duration?: string;
  stopCount?: number;
  boarding?: JourneyLocation;
  alighting?: JourneyLocation;
}
export interface Journey {
  source: 'google' | 'demo';
  steps: JourneyStep[];
  warnings: string[];
  duration?: string;
  originName: string;
  destinationName: string;
}
export interface DirectionsRequest {
  origin: Coordinates;
  destination: Coordinates;
  departureTime?: string;
  mode?: 'google' | 'demo';
}
