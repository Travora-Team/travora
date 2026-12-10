function createTravelerController(travelerService) {
  return {
    listHotels: async (req, res, next) => {
      try {
        const data = await travelerService.listHotelsCatalog(req.query);
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    bookHotel: async (req, res, next) => {
      try {
        const data = await travelerService.bookHotel(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'تم تأكيد حجزك الفندقي بنجاح وإضافته إلى قسم «رحلاتي»!',
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    listDestinations: async (req, res, next) => {
      try {
        const data = await travelerService.listDestinationsCatalog(req.query);
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    getDestinationDetails: async (req, res, next) => {
      try {
        const data = await travelerService.getDestinationDetails(req.params.slug);
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    getMyTrips: async (req, res, next) => {
      try {
        const data = await travelerService.getMyTrips({
          visitorId: req.query.visitorId,
          userId: req.auth?.user?.id || null,
        });
        res.json({ status: 'success', data });
      } catch (err) {
        next(err);
      }
    },

    saveTripPlan: async (req, res, next) => {
      try {
        const plan = await travelerService.saveTripPlan(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'تم حفظ خطة الرحلة في قسم «رحلاتي» بنجاح!',
          data: { plan },
        });
      } catch (err) {
        next(err);
      }
    },

    deleteTripPlan: async (req, res, next) => {
      try {
        const result = await travelerService.deleteTripPlan(req.params.id);
        res.json({ status: 'success', data: result });
      } catch (err) {
        next(err);
      }
    },

    bookService: async (req, res, next) => {
      try {
        const data = await travelerService.bookService(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'تم تأكيد حجزك بنجاح وإضافته إلى قسم «رحلاتي» ولوحة الشريك!',
          data,
        });
      } catch (err) {
        next(err);
      }
    },

    submitReview: async (req, res, next) => {
      try {
        const review = await travelerService.submitReview(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'شكراً لتقييمك! تم نشر تقييمك بنجاح.',
          data: { review },
        });
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req, res, next) => {
      try {
        const user = await travelerService.updateTravelerProfile(req.body, req.auth?.user || null);
        res.json({
          status: 'success',
          message: 'تم تحديث بيانات حسابك بنجاح.',
          data: { user },
        });
      } catch (err) {
        next(err);
      }
    },

    cancelBooking: async (req, res, next) => {
      try {
        const booking = await travelerService.cancelBooking(req.params.id);
        res.json({
          status: 'success',
          message: 'تم إلغاء الحجز بنجاح.',
          data: { booking },
        });
      } catch (err) {
        next(err);
      }
    },

    listSupportTickets: async (req, res, next) => {
      try {
        const tickets = await travelerService.listSupportTickets({
          visitorId: req.query.visitorId,
          userId: req.auth?.user?.id || null,
        });
        res.json({ status: 'success', data: { tickets } });
      } catch (err) {
        next(err);
      }
    },

    createSupportTicket: async (req, res, next) => {
      try {
        const ticket = await travelerService.createSupportTicket(req.body, req.auth?.user || null);
        res.status(201).json({
          status: 'success',
          message: 'تم إرسال تذكرة الدعم بنجاح وسيتم الرد عليك قريباً.',
          data: { ticket },
        });
      } catch (err) {
        next(err);
      }
    },

    listFavorites: async (req, res, next) => {
      try {
        const favorites = await travelerService.listFavorites({
          visitorId: req.query.visitorId,
          userId: req.auth?.user?.id || null,
        });
        res.json({ status: 'success', data: { favorites } });
      } catch (err) {
        next(err);
      }
    },

    toggleFavorite: async (req, res, next) => {
      try {
        const result = await travelerService.toggleFavorite(req.body, req.auth?.user || null);
        res.json({ status: 'success', data: result });
      } catch (err) {
        next(err);
      }
    },

    removeFavorite: async (req, res, next) => {
      try {
        const result = await travelerService.removeFavorite(req.params.id);
        res.json({ status: 'success', data: result });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createTravelerController;
