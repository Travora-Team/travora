const { Router } = require('express');
const createGuideProviderService = require('./guide.service');
const createGuideProviderController = require('./guide.controller');

function createGuideProviderRoutes(pool) {
  const router = Router();
  const service = createGuideProviderService(pool);
  const controller = createGuideProviderController(service);

  router.get('/', controller.listGuides);
  router.get('/dashboard', controller.getDashboard);

  // Tours
  router.post('/tours', controller.addGuidedTour);
  router.patch('/tours/:tourId', controller.updateGuidedTour);
  router.delete('/tours/:tourId', controller.deleteGuidedTour);

  // Bookings
  router.post('/bookings', controller.addBooking);
  router.patch('/bookings/:bookingId', controller.updateBookingStatus);

  // Reels
  router.post('/reels', controller.createReel);
  router.patch('/reels/:reelId', controller.updateReel);
  router.delete('/reels/:reelId', controller.deleteReel);

  // Schedule
  router.post('/schedule', controller.addScheduleSlot);
  router.delete('/schedule/:slotId', controller.deleteScheduleSlot);

  // Reviews & Messages
  router.post('/reviews/:reviewId/reply', controller.replyToReview);
  router.post('/messages', controller.addMessage);

  // Profile, Settings, Support
  router.patch('/profile', controller.updateProfile);
  router.patch('/settings', controller.updateSettings);
  router.post('/support-tickets', controller.createSupportTicket);

  router.patch('/:id/status', controller.updateGuideStatus);

  return router;
}

module.exports = createGuideProviderRoutes;
