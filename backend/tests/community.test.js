import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import User from "../models/User.js";
import { randomBytes } from "node:crypto";

test("authentication-first API protection, session persistence, roles and invalidation", async () => {
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  const db = await MongoMemoryServer.create();
  try {
    await mongoose.connect(db.getUri());
    const app = createApp();
    const member = request.agent(app);
    const header = { "X-SkillPulse": "1" };
    const credentials = {
      name: "Test Creator",
      username: "test_creator",
      email: "creator@example.test",
      password: "local-test-password",
    };

    const anonMe = await request(app).get("/api/auth/me").expect(200);
    assert.equal(anonMe.body.user, null);

    await request(app).get("/api/options").expect(401);
    await request(app).get("/api/posts").expect(401);
    await request(app).get("/api/users").expect(401);
    await request(app).get("/api/admin/stats").expect(401);
    await request(app).get("/uploads/nonexistent.mp4").expect(401);

    await member
      .post("/api/auth/signup")
      .set(header)
      .send(credentials)
      .expect(201);
    await request(app)
      .post("/api/auth/login")
      .set(header)
      .send({ ...credentials, password: "incorrect-password" })
      .expect(401);

    const meRes = await member.get("/api/auth/me").expect(200);
    assert.equal(meRes.body.user.username, "test_creator");
    const userId = meRes.body.user._id;

    await member.get("/api/options").expect(200);
    await member.get("/api/users").expect(200);
    await member.get(`/api/users/${userId}`).expect(200);
    await member.get(`/api/users/${userId}/reviews`).expect(200);
    await member.get("/api/admin/stats").expect(403);

    const post = await member
      .post("/api/posts")
      .set(header)
      .send({
        title: "Practice a skill",
        content: "Explain one step at a time.",
        type: "text",
        topic: "Writing",
      })
      .expect(201);
    const id = post.body.post._id;

    await request(app).get(`/api/posts/${id}`).expect(401);
    await request(app).get(`/api/posts/${id}/comments`).expect(401);
    await request(app).get(`/api/users/${userId}`).expect(401);
    await request(app).get(`/api/users/${userId}/reviews`).expect(401);

    await member.get(`/api/posts/${id}`).expect(200);
    await member.get(`/api/posts/${id}/comments`).expect(200);

    await member
      .put("/api/posts/" + id + "/reactions/save")
      .set(header)
      .send({ active: true })
      .expect(200);
    const saved = await member.get("/api/posts?saved=true").expect(200);
    assert.equal(saved.body.posts[0]._id, id);

    const secondDevice = request.agent(app);
    await secondDevice
      .post("/api/auth/login")
      .set(header)
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);
    await secondDevice.get("/api/posts").expect(200);

    await member
      .patch("/api/auth/password")
      .set(header)
      .send({
        currentPassword: credentials.password,
        newPassword: "updated-test-password",
      })
      .expect(200);
    await secondDevice.get("/api/posts").expect(401);
    await member.get("/api/posts").expect(200);

    await User.updateOne({ _id: userId }, { role: "admin" });
    await member.get("/api/admin/stats").expect(200);

    await member.post("/api/auth/logout").set(header).expect(200);
    const afterLogoutMe = await member.get("/api/auth/me").expect(200);
    assert.equal(afterLogoutMe.body.user, null);
    await member.get("/api/posts?saved=true").expect(401);
    await member.get("/api/posts").expect(401);
  } finally {
    await mongoose.disconnect();
    await db.stop();
  }
});

test("CORS and Origin validation allow deployed frontend and block untrusted origins", async () => {
  const previousEnv = {
    NODE_ENV: process.env.NODE_ENV,
    FRONTEND_URL: process.env.FRONTEND_URL,
    CLIENT_URL: process.env.CLIENT_URL,
  };
  process.env.NODE_ENV = "production";
  process.env.FRONTEND_URL = "https://custom.example.com/";
  process.env.CLIENT_URL = "https://client.example.com/";
  try {
    const app = createApp();
    const header = { "X-SkillPulse": "1" };

    const preflightAllowed = await request(app)
      .options("/api/auth/signup")
      .set("Origin", "https://redesign-2.onrender.com")
      .set("Access-Control-Request-Method", "POST")
      .expect(204);
    assert.equal(
      preflightAllowed.headers["access-control-allow-origin"],
      "https://redesign-2.onrender.com",
    );
    assert.equal(
      preflightAllowed.headers["access-control-allow-credentials"],
      "true",
    );

    const preflightBlocked = await request(app)
      .options("/api/auth/signup")
      .set("Origin", "https://evil.example.com")
      .set("Access-Control-Request-Method", "POST")
      .expect(200);
    assert.equal(
      preflightBlocked.headers["access-control-allow-origin"],
      undefined,
    );
    assert.equal(
      preflightBlocked.headers["access-control-allow-credentials"],
      undefined,
    );

    for (const endpoint of ["/api/auth/login", "/api/auth/signup"]) {
      await request(app)
        .post(endpoint)
        .set(header)
        .set("Origin", "https://redesign-2.onrender.com")
        .send({ email: "missing@example.com", password: "short" })
        .expect(400);

      await request(app)
        .post(endpoint)
        .set(header)
        .set("Origin", "https://custom.example.com")
        .send({ email: "missing@example.com", password: "short" })
        .expect(400);

      await request(app)
        .post(endpoint)
        .set(header)
        .set("Origin", "https://client.example.com")
        .send({ email: "missing@example.com", password: "short" })
        .expect(400);

      const blocked = await request(app)
        .post(endpoint)
        .set(header)
        .set("Origin", "https://evil.example.com")
        .send({ email: "missing@example.com", password: "short" })
        .expect(403);
      assert.equal(blocked.body.message, "This request origin is not allowed.");

      await request(app)
        .post(endpoint)
        .set("Origin", "https://redesign-2.onrender.com")
        .send({ email: "missing@example.com", password: "short" })
        .expect(403);
    }
  } finally {
    process.env.NODE_ENV = previousEnv.NODE_ENV;
    process.env.FRONTEND_URL = previousEnv.FRONTEND_URL;
    process.env.CLIENT_URL = previousEnv.CLIENT_URL;
  }
});
