function createHotelProviderController(hotelService) {
  return {
    listHotels: async (req, res, next) => {
      try {
        const hotels = await hotelService.listHotels(req.query);
        res.json({ status: 'success', data: { hotels } });
      } catch (err) {
        next(err);
      }
    },

    getDashboard: async (req, res, next) => {
      try {
        const dashboard = await hotelService.getHotelDashboard({
          providerId: req.query.providerId,
          userId: req.query.userId,
        });
        res.json({ status: 'success', data: dashboard });
      } catch (err) {
        next(err);
      }
    },

    createRoomType: async (req, res, next) => {
      try {
        const roomType = await hotelService.createRoomTypeForHotel(req.body);
        res.status(201).json({ status: 'success', message: 'تمت إضافة الغرفة بنجاح.', data: { roomType } });
      } catch (err) {
        next(err);
      }
    },

    updateRoom: async (req, res, next) => {
      try {
        const room = await hotelService.updateRoom(req.params.roomId, req.body);
        res.json({ status: 'success', message: 'تم تحديث بيانات الغرفة.', data: { room } });
      } catch (err) {
        next(err);
      }
    },

    deleteRoom: async (req, res, next) => {
      try {
        const data = await hotelService.deleteRoom(req.params.roomId, req.query);
        res.json({ status: 'success', message: 'تم حذف الغرفة.', data });
      } catch (err) {
        next(err);
      }
    },

    addBooking: async (req, res, next) => {
      try {
        const booking = await hotelService.addBooking(req.body);
        res.status(201).json({ status: 'success', message: 'تم تسجيل الحجز بنجاح.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    updateBookingStatus: async (req, res, next) => {
      try {
        const booking = await hotelService.updateBookingStatus(req.params.bookingId, req.body);
        res.json({ status: 'success', message: 'تم تحديث حالة الحجز.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    addAmenity: async (req, res, next) => {
      try {
        const amenity = await hotelService.addAmenity(req.body);
        res.status(201).json({ status: 'success', message: 'تمت إضافة المرفق بنجاح.', data: { amenity } });
      } catch (err) {
        next(err);
      }
    },

    deleteAmenity: async (req, res, next) => {
      try {
        const data = await hotelService.deleteAmenity(req.params.amenityId, req.query);
        res.json({ status: 'success', message: 'تم حذف المرفق.', data });
      } catch (err) {
        next(err);
      }
    },

    createReel: async (req, res, next) => {
      try {
        const reel = await hotelService.createReel(req.body);
        res.status(201).json({ status: 'success', message: 'تم نشر الريل بنجاح.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    updateReel: async (req, res, next) => {
      try {
        const reel = await hotelService.updateReel(req.params.reelId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الريل.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    deleteReel: async (req, res, next) => {
      try {
        const data = await hotelService.deleteReel(req.params.reelId);
        res.json({ status: 'success', message: 'تم حذف الريل.', data });
      } catch (err) {
        next(err);
      }
    },

    addOffer: async (req, res, next) => {
      try {
        const offer = await hotelService.addOffer(req.body);
        res.status(201).json({ status: 'success', message: 'تم إطلاق العرض بنجاح.', data: { offer } });
      } catch (err) {
        next(err);
      }
    },

    updateOffer: async (req, res, next) => {
      try {
        const offer = await hotelService.updateOffer(req.params.offerId, req.body);
        res.json({ status: 'success', message: 'تم تحديث العرض.', data: { offer } });
      } catch (err) {
        next(err);
      }
    },

    deleteOffer: async (req, res, next) => {
      try {
        const data = await hotelService.deleteOffer(req.params.offerId, req.query);
        res.json({ status: 'success', message: 'تم حذف العرض.', data });
      } catch (err) {
        next(err);
      }
    },

    replyToReview: async (req, res, next) => {
      try {
        const review = await hotelService.replyToReview(req.params.reviewId, req.body);
        res.json({ status: 'success', message: 'تم إرسال الرد.', data: { review } });
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req, res, next) => {
      try {
        const profile = await hotelService.updateProfile(req.body);
        res.json({ status: 'success', message: 'تم حفظ بيانات الفندق.', data: { profile } });
      } catch (err) {
        next(err);
      }
    },

    updateSettings: async (req, res, next) => {
      try {
        const settings = await hotelService.updateSettings(req.body);
        res.json({ status: 'success', message: 'تم حفظ الإعدادات.', data: { settings } });
      } catch (err) {
        next(err);
      }
    },

    createSupportTicket: async (req, res, next) => {
      try {
        const ticket = await hotelService.createSupportTicket(req.body);
        res.status(201).json({ status: 'success', message: 'تم إرسال تذكرة الدعم.', data: { ticket } });
      } catch (err) {
        next(err);
      }
    },

    updateHotelStatus: async (req, res, next) => {
      try {
        const hotel = await hotelService.updateHotelStatus(req.params.id, req.body.status);
        res.json({ status: 'success', message: 'تم تحديث حالة الفندق.', data: { hotel } });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createHotelProviderController;
