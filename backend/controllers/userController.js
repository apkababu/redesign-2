import User from "../models/User.js";
import Review from "../models/Review.js";
import Post from "../models/Post.js";
import { levels, publicUserFields } from "../config/options.js";
import {
  text,
  choice,
  list,
  id,
  pageQuery,
  searchRegex,
  fail,
} from "../middleware/validate.js";

export async function withRatings(users) {
  const stats = await Review.aggregate([
    { $match: { target: { $in: users.map((user) => user._id) } } },
    {
      $group: {
        _id: "$target",
        average: { $avg: "$score" },
        count: { $sum: 1 },
      },
    },
  ]);
  return users.map((user) => {
    const stat = stats.find((item) => String(item._id) === String(user._id));
    return {
      ...user,
      rating: stat ? Number(stat.average.toFixed(1)) : null,
      reviewCount: stat?.count || 0,
    };
  });
}
export async function listUsers(req, res) {
  const { page, limit, skip } = pageQuery(req.query);
  const filter = {};
  if (req.query.q) {
    const regex = searchRegex(req.query.q);
    filter.$or = [
      { name: regex },
      { username: regex },
      { bio: regex },
      { skills: regex },
    ];
  }
  if (req.query.level) filter.level = choice(req.query.level, levels, "level");
  if (req.query.verified === "true") filter.verified = true;
  const [users, total] = await Promise.all([
    User.find(filter)
      .select(publicUserFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);
  res.json({
    users: await withRatings(users),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
export async function getUser(req, res) {
  const user = await User.findById(id(req.params.id))
    .select(publicUserFields)
    .lean();
  if (!user) fail("Creator not found.", 404);
  const [profile] = await withRatings([user]);
  profile.postCount = await Post.countDocuments({
    author: user._id,
    deleted: false,
  });
  res.json({ user: profile });
}
export async function updateMe(req, res) {
  const updates = {
    name: text(req.body.name, "Name", 2, 60),
    bio: text(req.body.bio, "Bio", 0, 500),
    location: text(req.body.location, "Location", 0, 60),
    skills: list(req.body.skills, "Skills", 6),
    level: choice(req.body.level, levels, "level"),
  };
  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  })
    .select("+email")
    .lean();
  res.json({ user });
}
export async function getReviews(req, res) {
  const target = id(req.params.id);
  if (!(await User.exists({ _id: target }))) fail("Creator not found.", 404);
  const { page, limit, skip } = pageQuery(req.query);
  const [reviews, total, mine] = await Promise.all([
    Review.find({ target })
      .populate("author", publicUserFields)
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ target }),
    req.user ? Review.findOne({ target, author: req.user._id }).lean() : null,
  ]);
  res.json({ reviews, mine, total, page, pages: Math.ceil(total / limit) });
}
export async function saveReview(req, res) {
  const target = id(req.params.id);
  if (String(req.user._id) === target) fail("You cannot review yourself.");
  if (!(await User.exists({ _id: target }))) fail("Creator not found.", 404);
  const { score } = req.body;
  if (!Number.isInteger(score) || score < 1 || score > 5)
    fail("Choose a whole-number score from 1 to 5.");
  const content = text(req.body.content, "Review", 10, 1000);
  const review = await Review.findOneAndUpdate(
    { target, author: req.user._id },
    { score, content },
    { upsert: true, new: true, runValidators: true },
  ).populate("author", publicUserFields);
  res.json({ review });
}
export async function deleteReview(req, res) {
  const review = await Review.findById(id(req.params.reviewId));
  if (!review) fail("Review not found.", 404);
  if (
    String(review.author) !== String(req.user._id) &&
    req.user.role !== "admin"
  )
    fail("You cannot remove this review.", 403);
  await review.deleteOne();
  res.json({ message: "Review removed." });
}
