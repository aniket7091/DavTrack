import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

export const choices = {
  type: ["Bug", "Incident", "Improvement"],
  priority: ["Low", "Medium", "High", "Critical"],
  status: ["Open", "In Progress", "Resolved"],
  environment: ["Development", "Staging", "Production"],
};
const choice = (field, index = 0) => ({
  type: String,
  enum: choices[field],
  required: true,
  default: choices[field][index],
});
const schema = new mongoose.Schema(
  {
    issueKey: {
      type: String,
      unique: true,
      immutable: true,
      default: () => "DT-" + randomBytes(5).toString("hex").toUpperCase(),
    },
    title: { type: String, trim: true, required: true, maxLength: 160 },
    description: { type: String, trim: true, required: true, maxLength: 5000 },
    type: choice("type"),
    priority: choice("priority", 1),
    status: choice("status"),
    environment: choice("environment"),
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    resolvedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    toJSON: { versionKey: false },
  },
);
schema.index({ createdBy: 1, createdAt: -1, _id: -1 });
schema.index({ createdBy: 1, status: 1, priority: 1 });
schema.pre("validate", function () {
  if (this.isModified("status"))
    this.resolvedAt = this.status === "Resolved" ? new Date() : null;
});
export default mongoose.model("Issue", schema);
