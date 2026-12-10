function createTransportProviderController(transportService) {
  return {
    listTransportServices: async (req, res, next) => {
      try {
        const transportServices = await transportService.listTransportServices(req.query);
        res.json({ status: 'success', data: { transportServices } });
      } catch (err) {
        next(err);
      }
    },

    getDashboard: async (req, res, next) => {
      try {
        const dashboard = await transportService.getTransportDashboard({
          providerId: req.query.providerId,
          userId: req.query.userId,
          subtype: req.query.subtype,
        });
        res.json({ status: 'success', data: dashboard });
      } catch (err) {
        next(err);
      }
    },

    addVehicleService: async (req, res, next) => {
      try {
        const vehicle = await transportService.addVehicleService(req.body);
        res.status(201).json({ status: 'success', message: 'تمت إضافة المركبة إلى الأسطول بنجاح.', data: { vehicle } });
      } catch (err) {
        next(err);
      }
    },

    updateVehicle: async (req, res, next) => {
      try {
        const vehicle = await transportService.updateVehicle(req.params.vehicleId, req.body);
        res.json({ status: 'success', message: 'تم تحديث بيانات المركبة.', data: { vehicle } });
      } catch (err) {
        next(err);
      }
    },

    deleteVehicle: async (req, res, next) => {
      try {
        const data = await transportService.deleteVehicle(req.params.vehicleId, req.query);
        res.json({ status: 'success', message: 'تم حذف المركبة من الأسطول.', data });
      } catch (err) {
        next(err);
      }
    },

    addBooking: async (req, res, next) => {
      try {
        const booking = await transportService.addBooking(req.body);
        res.status(201).json({ status: 'success', message: 'تم تسجيل الحجز بنجاح.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    updateBookingStatus: async (req, res, next) => {
      try {
        const booking = await transportService.updateBookingStatus(req.params.bookingId, req.body);
        res.json({ status: 'success', message: 'تم تحديث حالة الحجز.', data: { booking } });
      } catch (err) {
        next(err);
      }
    },

    addRoute: async (req, res, next) => {
      try {
        const route = await transportService.addRoute(req.body);
        res.status(201).json({ status: 'success', message: 'تمت إضافة خط الرحلة بنجاح.', data: { route } });
      } catch (err) {
        next(err);
      }
    },

    deleteRoute: async (req, res, next) => {
      try {
        const data = await transportService.deleteRoute(req.params.routeId, req.query);
        res.json({ status: 'success', message: 'تم حذف خط الرحلة.', data });
      } catch (err) {
        next(err);
      }
    },

    createReel: async (req, res, next) => {
      try {
        const reel = await transportService.createReel(req.body);
        res.status(201).json({ status: 'success', message: 'تم نشر الريل بنجاح.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    updateReel: async (req, res, next) => {
      try {
        const reel = await transportService.updateReel(req.params.reelId, req.body);
        res.json({ status: 'success', message: 'تم تحديث الريل.', data: { reel } });
      } catch (err) {
        next(err);
      }
    },

    deleteReel: async (req, res, next) => {
      try {
        const data = await transportService.deleteReel(req.params.reelId);
        res.json({ status: 'success', message: 'تم حذف الريل.', data });
      } catch (err) {
        next(err);
      }
    },

    requestPayout: async (req, res, next) => {
      try {
        const payout = await transportService.requestPayout(req.body);
        res.status(201).json({ status: 'success', message: 'تم تقديم طلب سحب الأرباح بنجاح.', data: { payout } });
      } catch (err) {
        next(err);
      }
    },

    updateSettings: async (req, res, next) => {
      try {
        const settings = await transportService.updateSettings(req.body);
        res.json({ status: 'success', message: 'تم حفظ الإعدادات بنجاح.', data: { settings } });
      } catch (err) {
        next(err);
      }
    },

    createSupportTicket: async (req, res, next) => {
      try {
        const ticket = await transportService.createSupportTicket(req.body);
        res.status(201).json({ status: 'success', message: 'تم إرسال تذكرة الدعم بنجاح.', data: { ticket } });
      } catch (err) {
        next(err);
      }
    },

    updateTransportStatus: async (req, res, next) => {
      try {
        const transportServiceItem = await transportService.updateTransportStatus(req.params.id, req.body.status);
        res.json({ status: 'success', message: 'تم تحديث حالة خدمة النقل بنجاح.', data: { transportService: transportServiceItem } });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createTransportProviderController;
