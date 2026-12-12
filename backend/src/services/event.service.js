import prisma from "../config/database.js";

export async function createEvent(eventData) {

    return prisma.event.create({
        data: {
            eventCode: eventData.eventCode,
            name: eventData.name,
            venue: eventData.venue,
            category: eventData.category,
            dateTime: new Date(eventData.dateTime),
            ticketPrice: eventData.ticketPrice,
            seatsAvailable: eventData.seatsAvailable
        }
    });

}