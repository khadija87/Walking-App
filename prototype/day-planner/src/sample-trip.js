// A sample NYC trip in the format the import step exports.
// Opening hours are EXAMPLES for testing the planner, not verified, current hours.

export const SAMPLE_HOTEL = { name: 'Hotel near Herald Square', lat: 40.7497, lng: -73.9877 };

const daily = (open, close) => ({ default: [open, close] });

export const SAMPLE_PLACES = [
  { id: 'sample:w3', name: 'The Metropolitan Museum of Art', category: 'tourism/museum', lat: 40.7794, lng: -73.9632, hours: { default: ['10:00', '17:00'], fri: ['10:00', '21:00'], sat: ['10:00', '21:00'], wed: null } },
  { id: 'sample:w4', name: 'Museum of Modern Art', category: 'tourism/museum', lat: 40.7614, lng: -73.9776, hours: daily('10:30', '17:30') },
  { id: 'sample:w5', name: 'High Line', category: 'leisure/park', lat: 40.748, lng: -74.0048, hours: daily('07:00', '22:00') },
  { id: 'sample:n6', name: "Katz's Delicatessen", category: 'amenity/restaurant', lat: 40.7223, lng: -73.9874, hours: daily('08:00', '22:30'), note: 'pastrami!' },
  { id: 'sample:w10', name: 'Little Island', category: 'leisure/park', lat: 40.742, lng: -74.0103, hours: daily('06:00', '24:00') },
  { id: 'sample:n7', name: 'Strand Book Store', category: 'shop/books', lat: 40.7333, lng: -73.9906, hours: daily('10:00', '20:00') },
  { id: 'sample:n1', name: "Joe's Pizza", category: 'amenity/restaurant', lat: 40.7305, lng: -74.0021, hours: daily('10:00', '23:00'), note: 'best slice in town' },
  { id: 'sample:w7', name: 'Chelsea Market', category: 'shop/mall', lat: 40.7424, lng: -74.0061, hours: daily('07:00', '22:00') },
  { id: 'sample:w1', name: 'Central Park', category: 'leisure/park', lat: 40.7826, lng: -73.9656, hours: daily('06:00', '24:00'), visitMinutes: 90 },
  { id: 'sample:w6', name: 'Brooklyn Bridge', category: 'man_made/bridge', lat: 40.7061, lng: -73.9969, visitMinutes: 45 },
  { id: 'sample:w8', name: 'Washington Square Park', category: 'leisure/park', lat: 40.7308, lng: -73.9973, hours: daily('06:00', '24:00') },
  { id: 'sample:w9', name: 'Grand Central Terminal', category: 'building/train_station', lat: 40.7527, lng: -73.9772 },
  { id: 'sample:n8', name: 'Levain Bakery', category: 'shop/bakery', lat: 40.7799, lng: -73.9802, hours: daily('08:00', '22:00') },
  { id: 'sample:x1', name: 'The Met Cloisters', category: 'tourism/museum', lat: 40.8649, lng: -73.9319, hours: { default: ['10:00', '17:00'], wed: null } },
];
