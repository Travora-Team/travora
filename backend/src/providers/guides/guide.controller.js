function createGuideProviderController(guideService) {
  return {
    listGuides: async (req, res, next) => {
      try {
        const guides = await guideService.listGuides(req.query);
        res.json({ status: 'success', data: { guides } });
      } catch (err) {
        next(err);
      }
    },

    getDashboard: async (req, res, next) => {
      try {
        const dashboard = await guideService.getGuideDashboard({
          providerId: req.query.providerId,
          userId: req.query.userId,
        });
        res.json({ status: 'success', data: dashboard });
      } catch (err) {
        next(err);
      }
    },

    addGuidedTour: async (req, res, next) => {
      try {
        const tour = await guideService.addGuidedTour(req.body);
        res.status(201).json({ status: 'success', message: 'تمت إضافة الجولة السياحية بنجاح.', data: { tour } });
      } catch (err) {
        next(err);
      }
    },

    updateGuidedTour: async (req, res, next) => {
      try {
        const tour = await guideService.updateGuidedTour(req.params.tourId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الجولة السياحية.', data: { tour } });
      } catch (err) {
        next(err);
      }
    },

    deleteGuidedTour: async (req, res, next) => {
      try {
        const data = await guideService.deleteGuidedTour(req.params.tourId, req.query);
        res.json({ status: 'success', message: 'تم حذف الجولة.', data });
      } catch (err) {
        next(err);
      }
    },

    addBooking: async (req, res, next) => {
      try {
        const booking = await guideService.addBooking(req.body);
        res.status(201).json({ status: 'success', message: 'تم تسجيل الحجز بنجاح.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    updateBookingStatus: async (req, res, next) => {
      try {
        const booking = await guideService.updateBookingStatus(req.params.bookingId, req.body);
        res.json({ status: 'success', message: 'تم تحديث حالة الحجز.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    createReel: async (req, res, next) => {
      try {
        const reel = await guideService.createReel(req.body);
        res.status(201).json({ status: 'success', message: 'تم نشر الريل بنجاح.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    updateReel: async (req, res, next) => {
      try {
        const reel = await guideService.updateReel(req.params.reelId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الريل.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    deleteReel: async (req, res, next) => {
      try {
        const data = await guideService.deleteReel(req.params.reelId);
        res.json({ status: 'success', message: 'تم حذف الريل.', data });
      } catch (err) {
        next(err);
      }
    },

    addScheduleSlot: async (req, res, next) => {
      try {
        const slot = await guideService.addScheduleSlot(req.body);
        res.status(201).json({ status: 'success', message: 'تم تحديث الجدول الزمني.', data: { slot } });
      } catch (err) {
        next(err);
      }
    },

    deleteScheduleSlot: async (req, res, next) => {
      try {
        const data = await guideService.deleteScheduleSlot(req.params.slotId, req.query);
        res.json({ status: 'success', message: 'تم حذف الموعد من الجدول.', data });
      } catch (err) {
        next(err);
      }
    },

    replyToReview: async (req, res, next) => {
      try {
        const review = await guideService.replyToReview(req.params.reviewId, req.body);
        res.json({ status: 'success', message: 'تم إرسال الرد على التقييم.', data: { review } });
      } catch (err) {
        next(err);
      }
    },

    addMessage: async (req, res, next) => {
      try {
        const message = await guideService.addMessage(req.body);
        res.status(201).json({ status: 'success', message: 'تم إرسال الرسالة.', data: { message } });
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req, res, next) => {
      try {
        const profile = await guideService.updateProfile(req.body);
        res.json({ status: 'success', message: 'تم حفظ الملف المهني بنجاح.', data: { profile } });
      } catch (err) {
        next(err);
      }
    },

    updateSettings: async (req, res, next) => {
      try {
        const settings = await guideService.updateSettings(req.body);
        res.json({ status: 'success', message: 'تم حفظ الإعدادات بنجاح.', data: { settings } });
      } catch (err) {
        next(err);
      }
    },

    createSupportTicket: async (req, res, next) => {
      try {
        const ticket = await guideService.createSupportTicket(req.body);
        res.status(201).json({ status: 'success', message: 'تم إرسال تذكرة الدعم بنجاح.', data: { ticket } });
      } catch (err) {
        next(err);
      }
    },

    updateGuideStatus: async (req, res, next) => {
      try {
        const guide = await guideService.updateGuideStatus(req.params.id, req.body.status);
        res.json({ status: 'success', message: 'تم تحديث حالة المرشد السياحي بنجاح.', data: { guide } });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createGuideProviderController;
