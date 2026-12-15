import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxLength: 80 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxLength: 254,
    },
    password: { type: String, required: true, select: false, minLength: 8 },
  },
  { timestamps: true, versionKey: false },
);
schema.pre("save", async function () {
  if (this.isModified("password"))
    this.password = await bcrypt.hash(this.password, 12);
});
schema.set("toJSON", {
  transform(_doc, result) {
    delete result.password;
  },
});
export default mongoose.model("User", schema);
