const { Router } = require('express');
const createTravelerService = require('./traveler.service');
const createTravelerController = require('./traveler.controller');
const createAuthService = require('../auth/auth.service');
const { readToken } = require('../../shared/utils/session');

function createTravelerRoutes(pool, config) {
  const router = Router();
  const service = createTravelerService(pool);
  const controller = createTravelerController(service);
  const authService = createAuthService(pool, config);

  // Optional session authentication so both logged-in travelers and guests work seamlessly
  router.use(async (req, res, next) => {
    try {
      const token = readToken(req, config);
      if (token) {
        const auth = await authService.authenticate(token);
        if (auth) req.auth = auth;
      }
    } catch {
      // Proceed as guest
    }
    next();
  });

  router.get('/hotels', controller.listHotels);
  router.post('/bookings/hotel', controller.bookHotel);
  router.post('/bookings/service', controller.bookService);
  router.post('/reviews', controller.submitReview);
  router.patch('/profile', controller.updateProfile);

  router.get('/destinations', controller.listDestinations);
  router.get('/destinations/:slug', controller.getDestinationDetails);

  router.get('/my-trips', controller.getMyTrips);
  router.post('/plans', controller.saveTripPlan);
  router.delete('/plans/:id', controller.deleteTripPlan);
  router.patch('/bookings/:id/cancel', controller.cancelBooking);

  router.get('/support-tickets', controller.listSupportTickets);
  router.post('/support-tickets', controller.createSupportTicket);
  router.get('/favorites', controller.listFavorites);
  router.post('/favorites/toggle', controller.toggleFavorite);
  router.delete('/favorites/:id', controller.removeFavorite);

  return router;
}

module.exports = createTravelerRoutes;
