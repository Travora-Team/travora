function createRestaurantProviderController(restaurantService) {
  return {
    listRestaurants: async (req, res, next) => {
      try {
        const restaurants = await restaurantService.listRestaurants(req.query);
        res.json({ status: 'success', data: { restaurants } });
      } catch (err) {
        next(err);
      }
    },

    getDashboard: async (req, res, next) => {
      try {
        const dashboard = await restaurantService.getRestaurantDashboard({
          providerId: req.query.providerId,
          userId: req.query.userId,
        });
        res.json({ status: 'success', data: dashboard });
      } catch (err) {
        next(err);
      }
    },

    addMenuItem: async (req, res, next) => {
      try {
        const menuItem = await restaurantService.addMenuItem(req.body);
        res.status(201).json({
          status: 'success',
          message: 'تمت إضافة الطبق / باقة الضيافة إلى قائمة المطعم بنجاح.',
          data: { menuItem },
        });
      } catch (err) {
        next(err);
      }
    },

    updateMenuItem: async (req, res, next) => {
      try {
        const menuItem = await restaurantService.updateMenuItem(req.params.itemId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الطبق بنجاح.', data: { menuItem } });
      } catch (err) {
        next(err);
      }
    },

    deleteMenuItem: async (req, res, next) => {
      try {
        const data = await restaurantService.deleteMenuItem(req.params.itemId, req.query);
        res.json({ status: 'success', message: 'تم حذف الطبق من القائمة.', data });
      } catch (err) {
        next(err);
      }
    },

    addReservation: async (req, res, next) => {
      try {
        const reservation = await restaurantService.addReservation(req.body);
        res.status(201).json({
          status: 'success',
          message: 'تم تسجيل الحجز الجديد بنجاح.',
          data: { reservation },
        });
      } catch (err) {
        next(err);
      }
    },

    updateReservationStatus: async (req, res, next) => {
      try {
        const reservation = await restaurantService.updateReservationStatus(req.params.resId, req.body);
        res.json({ status: 'success', message: 'تم تحديث حالة الحجز بنجاح.', data: { reservation } });
      } catch (err) {
        next(err);
      }
    },

    createReel: async (req, res, next) => {
      try {
        const reel = await restaurantService.createReel(req.body);
        res.status(201).json({
          status: 'success',
          message: 'تم نشر الريل الجديد بنجاح وسيظهر للمسافرين في قسم الريلز.',
          data: { reel },
        });
      } catch (err) {
        next(err);
      }
    },

    updateReel: async (req, res, next) => {
      try {
        const reel = await restaurantService.updateReel(req.params.reelId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الريل بنجاح.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    deleteReel: async (req, res, next) => {
      try {
        const data = await restaurantService.deleteReel(req.params.reelId);
        res.json({ status: 'success', message: 'تم حذف الريل نهائياً.', data });
      } catch (err) {
        next(err);
      }
    },

    addOffer: async (req, res, next) => {
      try {
        const offer = await restaurantService.addOffer(req.body);
        res.status(201).json({ status: 'success', message: 'تم إنشاء العرض بنجاح.', data: { offer } });
      } catch (err) {
        next(err);
      }
    },

    updateOffer: async (req, res, next) => {
      try {
        const offer = await restaurantService.updateOffer(req.params.offerId, req.body);
        res.json({ status: 'success', message: 'تم تحديث العرض بنجاح.', data: { offer } });
      } catch (err) {
        next(err);
      }
    },

    deleteOffer: async (req, res, next) => {
      try {
        const data = await restaurantService.deleteOffer(req.params.offerId, req.query);
        res.json({ status: 'success', message: 'تم حذف العرض بنجاح.', data });
      } catch (err) {
        next(err);
      }
    },

    replyToReview: async (req, res, next) => {
      try {
        const review = await restaurantService.replyToReview(req.params.reviewId, req.body);
        res.json({ status: 'success', message: 'تم إرسال الرد على تقييم العميل.', data: { review } });
      } catch (err) {
        next(err);
      }
    },

    updateProfile: async (req, res, next) => {
      try {
        const profile = await restaurantService.updateProfile(req.body);
        res.json({ status: 'success', message: 'تم حفظ بيانات الملف التعريفي للمطعم.', data: { profile } });
      } catch (err) {
        next(err);
      }
    },

    updateSettings: async (req, res, next) => {
      try {
        const settings = await restaurantService.updateSettings(req.body);
        res.json({ status: 'success', message: 'تم حفظ إعدادات المطعم بنجاح.', data: { settings } });
      } catch (err) {
        next(err);
      }
    },

    createSupportTicket: async (req, res, next) => {
      try {
        const ticket = await restaurantService.createSupportTicket(req.body);
        res.status(201).json({
          status: 'success',
          message: 'تم إرسال تذكرة الدعم الفني بنجاح وسيتواصل معك فريق ترافورا قريباً.',
          data: { ticket },
        });
      } catch (err) {
        next(err);
      }
    },

    updateRestaurantStatus: async (req, res, next) => {
      try {
        const restaurant = await restaurantService.updateRestaurantStatus(req.params.id, req.body.status);
        res.json({ status: 'success', message: 'تم تحديث حالة المطعم بنجاح.', data: { restaurant } });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createRestaurantProviderController;
