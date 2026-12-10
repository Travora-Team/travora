const { Router } = require('express');
const createRestaurantProviderService = require('./restaurant.service');
const createRestaurantProviderController = require('./restaurant.controller');

function createRestaurantProviderRoutes(pool) {
  const router = Router();
  const service = createRestaurantProviderService(pool);
  const controller = createRestaurantProviderController(service);

  router.get('/', controller.listRestaurants);
  router.get('/dashboard', controller.getDashboard);

  // Menu Management
  router.post('/menu-items', controller.addMenuItem);
  router.patch('/menu-items/:itemId', controller.updateMenuItem);
  router.delete('/menu-items/:itemId', controller.deleteMenuItem);

  // Reservations & Orders
  router.post('/reservations', controller.addReservation);
  router.patch('/reservations/:resId', controller.updateReservationStatus);

  // Reels Studio (linked live to travora.travel_reels)
  router.post('/reels', controller.createReel);
  router.patch('/reels/:reelId', controller.updateReel);
  router.delete('/reels/:reelId', controller.deleteReel);

  // Offers & Discounts
  router.post('/offers', controller.addOffer);
  router.patch('/offers/:offerId', controller.updateOffer);
  router.delete('/offers/:offerId', controller.deleteOffer);

  // Customers & Reviews
  router.post('/reviews/:reviewId/reply', controller.replyToReview);

  // Restaurant Profile & Settings
  router.patch('/profile', controller.updateProfile);
  router.patch('/settings', controller.updateSettings);

  // Support Tickets
  router.post('/support-tickets', controller.createSupportTicket);

  router.patch('/:id/status', controller.updateRestaurantStatus);

  return router;
}

module.exports = createRestaurantProviderRoutes;
