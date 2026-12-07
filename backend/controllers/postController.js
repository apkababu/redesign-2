import path from "node:path";
import { rename } from "node:fs/promises";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Reaction from "../models/Reaction.js";
import Report from "../models/Report.js";
import {
  levels,
  topics,
  publicUserFields,
  reportReasons,
} from "../config/options.js";
import {
  text,
  choice,
  list,
  id,
  pageQuery,
  searchRegex,
  fail,
} from "../middleware/validate.js";
import { uploadDir, inspectVideo, removeFile } from "../video.js";

export async function activePost(postId) {
  const post = await Post.findOne({ _id: id(postId), deleted: false });
  if (!post) fail("Post not found or removed.", 404);
  return post;
}
async function decorate(posts, user) {
  const ids = posts.map((post) => post._id);
  const [likes, comments, mine] = await Promise.all([
    Reaction.aggregate([
      { $match: { post: { $in: ids }, type: "like" } },
      { $group: { _id: "$post", count: { $sum: 1 } } },
    ]),
    Comment.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: "$post", count: { $sum: 1 } } },
    ]),
    user ? Reaction.find({ post: { $in: ids }, user: user._id }).lean() : [],
  ]);
  return posts.map((post) => ({
    ...post,
    likeCount:
      likes.find((item) => String(item._id) === String(post._id))?.count || 0,
    commentCount:
      comments.find((item) => String(item._id) === String(post._id))?.count ||
      0,
    liked: mine.some(
      (item) => String(item.post) === String(post._id) && item.type === "like",
    ),
    saved: mine.some(
      (item) => String(item.post) === String(post._id) && item.type === "save",
    ),
  }));
}
export async function listPosts(req, res) {
  const { page, limit, skip } = pageQuery(req.query);
  const filter = { deleted: false };
  if (req.query.type)
    filter.type = choice(req.query.type, ["text", "video"], "post format");
  if (req.query.topic) filter.topic = choice(req.query.topic, topics, "topic");
  if (req.query.author) filter.author = id(req.query.author);
  if (req.query.saved === "true") {
    if (!req.user) fail("Please sign in to view saved posts.", 401);
    filter._id = {
      $in: await Reaction.find({ user: req.user._id, type: "save" }).distinct(
        "post",
      ),
    };
  }
  if (req.query.level || req.query.verified === "true") {
    const userFilter = {};
    if (req.query.level)
      userFilter.level = choice(req.query.level, levels, "level");
    if (req.query.verified === "true") userFilter.verified = true;
    if (filter.author) userFilter._id = filter.author;
    filter.author = { $in: await User.find(userFilter).distinct("_id") };
  }
  if (req.query.q) {
    const regex = searchRegex(req.query.q);
    const authors = await User.find({
      $or: [{ name: regex }, { username: regex }],
    }).distinct("_id");
    filter.$or = [
      { title: regex },
      { content: regex },
      { tags: regex },
      { author: { $in: authors } },
    ];
  }
  const [posts, total] = await Promise.all([
    Post.find(filter)
      .populate("author", publicUserFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Post.countDocuments(filter),
  ]);
  res.json({
    posts: await decorate(posts, req.user),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
export async function getPost(req, res) {
  const doc = await activePost(req.params.id);
  await doc.populate("author", publicUserFields);
  const [post] = await decorate([doc.toObject()], req.user);
  res.json({ post });
}
function postFields(body) {
  let tags = body.tags || [];
  if (typeof tags === "string") {
    try {
      tags = JSON.parse(tags);
    } catch {
      fail("Tags must be a list.");
    }
  }
  return {
    title: text(body.title, "Title", 5, 100),
    content: text(body.content, "Post", 10, 5000),
    topic: choice(body.topic, topics, "topic"),
    tags: list(tags, "Tags"),
  };
}
export async function createPost(req, res) {
  let finalPath;
  let saved = false;
  try {
    const fields = postFields(req.body);
    const type = choice(req.body.type, ["text", "video"], "post format");
    let videoFile = "",
      videoDuration = 0;
    if (type === "video") {
      if (!req.file) fail("Choose a video file.");
      const result = await inspectVideo(req.file);
      videoFile = `${req.file.filename}${result.extension}`;
      videoDuration = result.duration;
      finalPath = path.join(uploadDir, videoFile);
      await rename(req.file.path, finalPath);
    } else if (req.file) fail("Text posts cannot have video files.");
    const post = await Post.create({
      ...fields,
      type,
      videoFile,
      videoDuration,
      author: req.user._id,
    });
    saved = true;
    await post.populate("author", publicUserFields);
    res
      .status(201)
      .json({ post: (await decorate([post.toObject()], req.user))[0] });
  } finally {
    await removeFile(req.file?.path);
    if (!saved) await removeFile(finalPath);
  }
}
export async function updatePost(req, res) {
  const post = await activePost(req.params.id);
  if (String(post.author) !== String(req.user._id))
    fail("Only the author can edit this post.", 403);
  Object.assign(post, postFields(req.body));
  await post.save();
  await post.populate("author", publicUserFields);
  res.json({ post: (await decorate([post.toObject()], req.user))[0] });
}
export async function removePost(post) {
  // Pehle hide karo, phir related data aur video saaf karo.
  post.deleted = true;
  await post.save();
  await Promise.all([
    Reaction.deleteMany({ post: post._id }),
    Comment.deleteMany({ post: post._id }),
    Report.updateMany(
      { post: post._id, status: "open" },
      { status: "removed" },
    ),
    post.videoFile ? removeFile(path.join(uploadDir, post.videoFile)) : null,
  ]);
}
export async function deletePost(req, res) {
  const post = await activePost(req.params.id);
  if (String(post.author) !== String(req.user._id) && req.user.role !== "admin")
    fail("You cannot delete this post.", 403);
  await removePost(post);
  res.json({ message: "Post removed." });
}
export async function setReaction(req, res) {
  const post = await activePost(req.params.id);
  const type = choice(req.params.type, ["like", "save"], "reaction");
  if (typeof req.body.active !== "boolean")
    fail("Active must be true or false.");
  const filter = { post: post._id, user: req.user._id, type };
  if (req.body.active) {
    try {
      await Reaction.updateOne(
        filter,
        { $setOnInsert: filter },
        { upsert: true },
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  } else await Reaction.deleteOne(filter);
  res.json({
    active: req.body.active,
    likeCount: await Reaction.countDocuments({ post: post._id, type: "like" }),
  });
}
export async function listComments(req, res) {
  const post = await activePost(req.params.id);
  const { page, limit, skip } = pageQuery(req.query, 20);
  const [comments, total] = await Promise.all([
    Comment.find({ post: post._id })
      .populate("author", publicUserFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Comment.countDocuments({ post: post._id }),
  ]);
  res.json({ comments, total, page, pages: Math.ceil(total / limit) });
}
export async function addComment(req, res) {
  const post = await activePost(req.params.id);
  const comment = await Comment.create({
    post: post._id,
    author: req.user._id,
    content: text(req.body.content, "Comment", 1, 1200),
  });
  await comment.populate("author", publicUserFields);
  res.status(201).json({ comment });
}
export async function deleteComment(req, res) {
  const comment = await Comment.findById(id(req.params.commentId));
  if (!comment) fail("Comment not found.", 404);
  const post = await activePost(String(comment.post));
  const allowed = [String(comment.author), String(post.author)].includes(
    String(req.user._id),
  );
  if (!allowed && req.user.role !== "admin")
    fail("You cannot delete this comment.", 403);
  await comment.deleteOne();
  res.json({ message: "Comment removed." });
}
export async function reportPost(req, res) {
  const post = await activePost(req.params.id);
  if (String(post.author) === String(req.user._id))
    fail("You can delete your own post from its page.");
  const reason = choice(req.body.reason, reportReasons, "reason");
  const details = text(req.body.details || "", "Details", 0, 500);
  await Report.create({
    post: post._id,
    reporter: req.user._id,
    reason,
    details,
  });
  res
    .status(201)
    .json({ message: "Report sent to the community administrator." });
}
