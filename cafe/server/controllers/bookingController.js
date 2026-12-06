const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const { sendAdminEnquiryNotification, sendCustomerEnquiryConfirmation } = require('../utils/emailService');

exports.createBooking = async (req, res, next) => {
  try {
    const newBooking = new Booking(req.body);
    const savedBooking = await newBooking.save();

    // 1. Create Notification record for Admin Dashboard
    try {
      await Notification.create({
        type: 'BOOKING_CREATED',
        refModel: 'Booking',
        ref: savedBooking._id,
        message: `New Enquiry / Booking from ${savedBooking.name} (${savedBooking.service}) for ${savedBooking.date || 'TBD'} ${savedBooking.time || ''}`,
      });
    } catch (notifErr) {
      console.warn('Admin notification creation error:', notifErr.message);
    }

    // 2. Dispatch email notification to Admin (non-blocking)
    sendAdminEnquiryNotification({
      name: savedBooking.name,
      email: savedBooking.email,
      phone: savedBooking.phone || '',
      service: savedBooking.service,
      date: savedBooking.date || 'Flexible',
      time: savedBooking.time || 'Flexible',
      id: savedBooking._id,
    }).catch(err => console.warn('Admin enquiry email warning:', err.message));

    // 3. Dispatch confirmation email to Customer (non-blocking)
    if (savedBooking.email) {
      sendCustomerEnquiryConfirmation({
        name: savedBooking.name,
        email: savedBooking.email,
        service: savedBooking.service,
        date: savedBooking.date || '',
        time: savedBooking.time || '',
      }).catch(err => console.warn('Customer enquiry email warning:', err.message));
    }

    res.status(201).json({
      success: true,
      data: savedBooking,
      message: 'Booking received successfully'
    });
  } catch (error) {
    // Pass to global error handler
    error.statusCode = 400;
    error.code = 'BOOKING_CREATION_FAILED';
    next(error);
  }
};
