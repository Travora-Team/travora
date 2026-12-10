const { Router } = require('express');
const createTransportProviderService = require('./transport.service');
const createTransportProviderController = require('./transport.controller');

function createTransportProviderRoutes(pool) {
  const router = Router();
  const service = createTransportProviderService(pool);
  const controller = createTransportProviderController(service);

  router.get('/', controller.listTransportServices);
  router.get('/dashboard', controller.getDashboard);

  // Fleet Vehicles
  router.post('/vehicles', controller.addVehicleService);
  router.patch('/vehicles/:vehicleId', controller.updateVehicle);
  router.delete('/vehicles/:vehicleId', controller.deleteVehicle);

  // Bookings
  router.post('/bookings', controller.addBooking);
  router.patch('/bookings/:bookingId', controller.updateBookingStatus);

  // Routes & Transfers
  router.post('/routes', controller.addRoute);
  router.delete('/routes/:routeId', controller.deleteRoute);

  // Reels
  router.post('/reels', controller.createReel);
  router.patch('/reels/:reelId', controller.updateReel);
  router.delete('/reels/:reelId', controller.deleteReel);

  // Payouts, Settings, Support
  router.post('/payouts', controller.requestPayout);
  router.patch('/settings', controller.updateSettings);
  router.post('/support-tickets', controller.createSupportTicket);

  router.patch('/:id/status', controller.updateTransportStatus);

  return router;
}

module.exports = createTransportProviderRoutes;
