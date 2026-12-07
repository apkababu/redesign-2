import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import { randomBytes } from "node:crypto";

test("signup, protected publishing, saved posts and session invalidation", async () => {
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
    await member
      .put("/api/posts/" + id + "/reactions/save")
      .set(header)
      .send({ active: true })
      .expect(200);
    const saved = await member.get("/api/posts?saved=true").expect(200);
    assert.equal(saved.body.posts[0]._id, id);
    await member.post("/api/auth/logout").set(header).expect(200);
    await member.get("/api/posts?saved=true").expect(401);
  } finally {
    await mongoose.disconnect();
    await db.stop();
  }
});
