import { BaseEntity } from './common';

export interface FlightSearchQuery {
  originAirport: string;
  destinationAirport: string;
  departureDate: string;
  returnDate?: string;
  passengers: {
    adults: number;
    children: number;
    infants: number;
  };
  seatClass: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
}

export interface TrainSearchQuery {
  originStation: string;
  destinationStation: string;
  departureDate: string;
  adults: number;
  infants: number;
}

export interface TravelBooking extends BaseEntity {
  bookingCode: string;
  type: 'FLIGHT' | 'TRAIN';
  passengerNames: string[];
  departureSchedule: string;
  arrivalSchedule: string;
  carrierName: string;
  carrierCode: string;
  totalFare: number;
  status: 'PENDING' | 'ISSUED' | 'CANCELLED' | 'REFUNDED';
}
