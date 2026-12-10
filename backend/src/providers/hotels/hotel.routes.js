const { Router } = require('express');
const createHotelProviderService = require('./hotel.service');
const createHotelProviderController = require('./hotel.controller');

function createHotelProviderRoutes(pool) {
  const router = Router();
  const service = createHotelProviderService(pool);
  const controller = createHotelProviderController(service);

  router.get('/', controller.listHotels);
  router.get('/dashboard', controller.getDashboard);

  // Rooms
  router.post('/rooms', controller.createRoomType);
  router.patch('/rooms/:roomId', controller.updateRoom);
  router.delete('/rooms/:roomId', controller.deleteRoom);

  // Bookings
  router.post('/bookings', controller.addBooking);
  router.patch('/bookings/:bookingId', controller.updateBookingStatus);

  // Amenities
  router.post('/amenities', controller.addAmenity);
  router.delete('/amenities/:amenityId', controller.deleteAmenity);

  // Reels
  router.post('/reels', controller.createReel);
  router.patch('/reels/:reelId', controller.updateReel);
  router.delete('/reels/:reelId', controller.deleteReel);

  // Offers & Reviews
  router.post('/offers', controller.addOffer);
  router.patch('/offers/:offerId', controller.updateOffer);
  router.delete('/offers/:offerId', controller.deleteOffer);
  router.post('/reviews/:reviewId/reply', controller.replyToReview);

  // Profile, Settings, Support
  router.patch('/profile', controller.updateProfile);
  router.patch('/settings', controller.updateSettings);
  router.post('/support-tickets', controller.createSupportTicket);

  router.patch('/:id/status', controller.updateHotelStatus);

  return router;
}

module.exports = createHotelProviderRoutes;
