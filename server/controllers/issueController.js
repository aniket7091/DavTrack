import Issue, { choices } from "../models/Issue.js";
import { ok, fail } from "../middleware/errorMiddleware.js";

export async function loadIssue(req, res, next) {
  req.issue = await Issue.findOne({
    _id: req.params.id,
    createdBy: req.user._id,
  });
  if (!req.issue) return fail(res, 404, "Issue not found");
  next();
}
export async function create(req, res) {
  const issue = await Issue.create({ ...req.input, createdBy: req.user._id });
  return ok(res, issue, "Issue created", 201);
}
export async function update(req, res) {
  req.issue.set(req.input);
  await req.issue.save();
  return ok(res, req.issue, "Issue updated");
}
export async function remove(req, res) {
  await Issue.deleteOne({ _id: req.issue._id, createdBy: req.user._id });
  return ok(res, null, "Issue deleted");
}
export async function list(req, res) {
  const {
    page = 1,
    limit = 10,
    sort = "createdAt",
    order = "desc",
    search,
    ...fields
  } = req.input;
  const match = { createdBy: req.user._id, ...fields };
  if (search) {
    const pattern = new RegExp(
      search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    match.$or = [
      { title: pattern },
      { description: pattern },
      { issueKey: pattern },
    ];
  }
  const direction = order === "asc" ? 1 : -1;
  const sorting =
    sort === "priority"
      ? [
          {
            $set: { rank: { $indexOfArray: [choices.priority, "$priority"] } },
          },
          { $sort: { rank: direction, createdAt: -1, _id: -1 } },
        ]
      : [{ $sort: { createdAt: direction, _id: direction } }];
  const [items, total] = await Promise.all([
    Issue.aggregate([
      { $match: match },
      ...sorting,
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $unset: ["rank", "__v"] },
    ]),
    Issue.countDocuments(match),
  ]);
  return ok(res, {
    items,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  });
}

export async function stats(req, res) {
  const match = { createdBy: req.user._id };
  const [groups, recent] = await Promise.all([
    Issue.aggregate([
      { $match: match },
      {
        $group: {
          _id: { status: "$status", priority: "$priority" },
          count: { $sum: 1 },
        },
      },
    ]),
    Issue.find(match).sort({ createdAt: -1, _id: -1 }).limit(5),
  ]);
  const counts = (values) => Object.fromEntries(values.map((key) => [key, 0]));
  const byStatus = counts(choices.status),
    byPriority = counts(choices.priority);
  let total = 0,
    criticalUnresolved = 0;
  for (const {
    _id: { status, priority },
    count,
  } of groups) {
    total += count;
    byStatus[status] += count;
    byPriority[priority] += count;
    if (priority === "Critical" && status !== "Resolved")
      criticalUnresolved += count;
  }
  return ok(res, {
    total,
    open: byStatus.Open,
    inProgress: byStatus["In Progress"],
    resolved: byStatus.Resolved,
    criticalUnresolved,
    resolutionRate: total ? Math.round((byStatus.Resolved * 100) / total) : 0,
    byStatus,
    byPriority,
    recent,
  });
}
