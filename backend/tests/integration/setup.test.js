import request from "supertest";
import app from "../../src/app.js";

test("Express application is accessible", async () => {
    const response = await request(app)
        .get("/non-existent-route");

    expect(response.status).toBe(404);
});