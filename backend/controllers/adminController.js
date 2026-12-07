import User from "../models/User.js";
import Post from "../models/Post.js";
import Report from "../models/Report.js";
import { publicUserFields } from "../config/options.js";
import { id, fail, choice, pageQuery } from "../middleware/validate.js";
import { removePost } from "./postController.js";

export async function stats(req, res) {
  const [creators, posts, videos, verified, reports] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments({ deleted: false }),
    Post.countDocuments({ deleted: false, type: "video" }),
    User.countDocuments({ verified: true }),
    Report.countDocuments({ status: "open" }),
  ]);
  res.json({ creators, posts, videos, verified, reports });
}
export async function verifyUser(req, res) {
  if (typeof req.body.verified !== "boolean")
    fail("Verified must be true or false.");
  const user = await User.findByIdAndUpdate(
    id(req.params.id),
    { verified: req.body.verified },
    { new: true },
  ).select(publicUserFields);
  if (!user) fail("Creator not found.", 404);
  res.json({ user });
}
export async function listReports(req, res) {
  const { page, limit, skip } = pageQuery(req.query);
  const status = choice(
    req.query.status || "open",
    ["open", "dismissed", "removed"],
    "status",
  );
  const [reports, total] = await Promise.all([
    Report.find({ status })
      .populate("reporter", "name username")
      .populate({
        path: "post",
        select: "title content author deleted",
        populate: { path: "author", select: "name username" },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments({ status }),
  ]);
  res.json({ reports, total, page, pages: Math.ceil(total / limit) });
}
export async function resolveReport(req, res) {
  const action = choice(req.body.action, ["dismiss", "remove"], "action");
  const report = await Report.findById(id(req.params.id));
  if (!report) fail("Report not found.", 404);
  if (report.status !== "open")
    fail("This report has already been resolved.", 409);
  if (action === "remove") {
    const post = await Post.findById(report.post);
    if (post) await removePost(post);
    report.status = "removed";
  } else report.status = "dismissed";
  await report.save();
  res.json({
    message:
      action === "remove"
        ? "Post removed and reports resolved."
        : "Report dismissed.",
  });
}
