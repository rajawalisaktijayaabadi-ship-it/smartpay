import { FlightSearchQuery, TrainSearchQuery, TravelBooking } from '../../types/travel';

export class TravelService {
  async searchFlights(query: FlightSearchQuery) {
    // Adapter gateway mock response for flight queries
    return [
      {
        flightId: 'GA-401',
        airline: 'Garuda Indonesia',
        flightNumber: 'GA 401',
        origin: query.originAirport,
        destination: query.destinationAirport,
        departureTime: '08:30 WIB',
        arrivalTime: '11:15 WITA',
        duration: '1j 45m (Langsung)',
        pricePerPax: 1420000,
        availableSeats: 9,
      },
      {
        flightId: 'QG-682',
        airline: 'Citilink',
        flightNumber: 'QG 682',
        origin: query.originAirport,
        destination: query.destinationAirport,
        departureTime: '13:00 WIB',
        arrivalTime: '15:45 WITA',
        duration: '1j 45m (Langsung)',
        pricePerPax: 980000,
        availableSeats: 15,
      },
    ];
  }

  async searchTrains(query: TrainSearchQuery) {
    return [
      {
        trainId: 'ARGO-BROMO-01',
        trainName: 'Argo Bromo Anggrek (Eksekutif)',
        origin: query.originStation,
        destination: query.destinationStation,
        departureTime: '08:20 WIB',
        arrivalTime: '16:30 WIB',
        duration: '8j 10m',
        pricePerPax: 650000,
        availableSeats: 24,
      },
    ];
  }
}

export const travelService = new TravelService();
