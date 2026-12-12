import "dotenv/config";
import bcrypt from "bcrypt";

// Prevent accidentally seeding the test or production database.
const databaseUrl = new URL(process.env.DATABASE_URL);

if (
    process.env.NODE_ENV === "test" ||
    !["localhost", "127.0.0.1"].includes(databaseUrl.hostname) ||
    databaseUrl.pathname !== "/event_dev"
) {
    throw new Error("Demo seeding is only allowed on event_dev");
}

const { default: prisma } = await import(
    "../src/config/database.js"
);

function futureDate(days) {
    return new Date(
        Date.now() + days * 24 * 60 * 60 * 1000
    );
}

async function seed() {
    const passwordHash = await bcrypt.hash("Password123", 10);

    // Demo admin
    await prisma.user.upsert({
        where: {
            email: "admin@example.com"
        },
        update: {},
        create: {
            name: "Demo Admin",
            email: "admin@example.com",
            passwordHash,
            role: "ADMIN"
        }
    });

    // Demo user
    await prisma.user.upsert({
        where: {
            email: "user@example.com"
        },
        update: {},
        create: {
            name: "Demo User",
            email: "user@example.com",
            passwordHash,
            role: "USER"
        }
    });

    const events = [
        {
            eventCode: "EVT-001",
            name: "Tech Innovation Conference",
            venue: "Pune Convention Centre",
            category: "CONFERENCE",
            dateTime: futureDate(7),
            ticketPrice: 49900,
            seatsAvailable: 150
        },
        {
            eventCode: "EVT-002",
            name: "Live Music Festival",
            venue: "Mumbai Exhibition Centre",
            category: "CONCERT",
            dateTime: futureDate(14),
            ticketPrice: 99900,
            seatsAvailable: 250
        },
        {
            eventCode: "EVT-003",
            name: "Cricket Championship",
            venue: "Pune Cricket Stadium",
            category: "SPORTS",
            dateTime: futureDate(21),
            ticketPrice: 79900,
            seatsAvailable: 500
        },
        {
            eventCode: "EVT-004",
            name: "Stand-up Comedy Night",
            venue: "Nashik Auditorium",
            category: "THEATRE",
            dateTime: futureDate(10),
            ticketPrice: 39900,
            seatsAvailable: 80
        },
        {
            eventCode: "EVT-005",
            name: "Acoustic Music Evening",
            venue: "Pune",
            category: "CONCERT",
            dateTime: futureDate(5),
            ticketPrice: 29900,
            seatsAvailable: 0
        },
        {
            eventCode: "EVT-006",
            name: "Developer Meetup",
            venue: "Mumbai",
            category: "CONFERENCE",
            dateTime: futureDate(-5),
            ticketPrice: 0,
            seatsAvailable: 50
        }
    ];

    for (const event of events) {
        await prisma.event.upsert({
            where: {
                eventCode: event.eventCode
            },
            update: {},
            create: event
        });
    }

    console.log("Demo data seeded successfully");
}

try {
    await seed();
} catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}