ALTER TABLE "Event"
ADD CONSTRAINT "event_ticket_price_check"
CHECK ("ticketPrice" >= 0);

ALTER TABLE "Event"
ADD CONSTRAINT "event_seats_available_check"
CHECK ("seatsAvailable" >= 0);

ALTER TABLE "Booking"
ADD CONSTRAINT "booking_tickets_check"
CHECK ("tickets" >= 1);

ALTER TABLE "Booking"
ADD CONSTRAINT "booking_total_price_check"
CHECK ("totalPrice" >= 0);