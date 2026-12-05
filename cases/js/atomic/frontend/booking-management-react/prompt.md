# Booking Management

Build a reservation management application in `src/App.jsx` using the provided React starter.

## 1. Availability and booking creation

- Provide date and time selection.
- Display available capacity for each time slot.
- A slot is unavailable when confirmed bookings reach its capacity.
- Allow users to create a booking only when the selected slot has capacity.
- Prevent duplicate submissions and overbooking.
- Show a confirmation with the created booking reference.
- Use `data-testid="availability-grid"` for the availability display.
- Use `data-testid="booking-form"` for the booking form.

## 2. Booking management

- Display existing bookings with a reference, date, time, and status.
- Allow users to select a booking and view its details.
- Use distinct statuses for Confirmed, Waitlisted, and Cancelled.
- Use `data-testid="booking-list"` and `data-testid="booking-details"`.

## 3. Rescheduling

- Allow confirmed bookings to be rescheduled to another available slot.
- Do not allow rescheduling into a full slot.
- Do not change the original booking if the requested slot is unavailable.
- Do not allow a booking to be rescheduled to its existing date and time.
- Show a clear success or error message after an attempt.
- Use `data-testid="reschedule-date"`, `data-testid="reschedule-time"`, and `data-testid="reschedule-booking"`.

## 4. Cancellation rules

- A confirmed booking can be cancelled only more than 24 hours before its scheduled time.
- Bookings within the 24-hour cancellation window cannot be cancelled.
- Ask for confirmation before cancelling an eligible booking.
- On confirmation, update the booking status to Cancelled.
- Release its capacity so another customer can book the slot.
- Use `data-testid="cancel-booking"` and `data-testid="cancellation-dialog"`.

## 5. Waitlist

- When a user attempts to book a full slot, do not create a confirmed booking.
- Offer the user the option to join the waitlist for that date and time.
- Display waitlisted entries separately from confirmed bookings.
- When a confirmed booking is cancelled, promote the earliest waitlisted entry for that same slot if one exists.
- Promotion must consume the newly available capacity.
- Use `data-testid="waitlist"` and `data-testid="join-waitlist"`.

## 6. Live availability updates

- Provide a control that simulates an external capacity update.
- When activated, update the affected slot's capacity and availability immediately.
- If a slot becomes full, prevent new bookings and rescheduling into it.
- Do not silently change existing confirmed bookings.
- Use `data-testid="refresh-availability"`.

## 7. Status timeline

- Show a timeline for the selected booking.
- Include booking creation and subsequent rescheduling, cancellation, or waitlist promotion events.
- Keep the timeline consistent with the booking's current status.
- Use `data-testid="booking-timeline"`.

## Required test IDs

- `booking-dashboard`
- `availability-grid`
- `booking-form`
- `booking-date`
- `booking-time`
- `customer-name`
- `create-booking`
- `booking-list`
- `booking-details`
- `booking-timeline`
- `reschedule-date`
- `reschedule-time`
- `reschedule-booking`
- `cancel-booking`
- `cancellation-dialog`
- `confirm-cancellation`
- `waitlist`
- `join-waitlist`
- `refresh-availability`

## Interaction and accessibility requirements

- Use semantic form controls and buttons with accessible labels.
- Show capacity as available seats and total capacity.
- Validate required customer and date/time fields.
- Prevent overbooking and duplicate actions.
- Keep state consistent when the selected booking changes.
- Provide visible feedback for success, validation errors, and unavailable slots.
- Keep the implementation self-contained in `src/App.jsx`.
- Do not add external dependencies or separate CSS files.
