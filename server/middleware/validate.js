import {
  body,
  param,
  query,
  validationResult,
  matchedData,
} from "express-validator";
import { choices } from "../models/Issue.js";
import { fail } from "./errorMiddleware.js";

function validate(location, fields) {
  const names = Object.keys(fields);
  return [
    ...Object.values(fields),
    (req, res, next) => {
      const source = location === "query" ? req.query : req.body;
      if (
        !source ||
        typeof source !== "object" ||
        Array.isArray(source) ||
        Object.keys(source).some((k) => !names.includes(k)) ||
        (location === "body" && !Object.keys(source).length)
      )
        return fail(res, 400, "Missing or unknown fields");
      const errors = validationResult(req)
        .array({ onlyFirstError: true })
        .map(({ path }) => ({ field: path, message: "Invalid " + path }));
      if (errors.length) return fail(res, 400, "Validation failed", errors);
      req.input = matchedData(req, { locations: [location] });
      next();
    },
  ];
}
const text = (field, max) =>
  body(field).isString().bail().trim().isLength({ min: 1, max });
export const credentials = (register) =>
  validate("body", {
    ...(register ? { name: text("name", 80) } : {}),
    email: text("email", 254).isEmail().toLowerCase(),
    password: body("password")
      .isString()
      .bail()
      .isLength({ min: 8 })
      .custom((v) => v.trim().length > 0 && Buffer.byteLength(v) <= 72),
  });
function enums(field) {
  return Object.fromEntries(
    Object.entries(choices).map(([k, values]) => [
      k,
      field(k).optional().isString().bail().isIn(values),
    ]),
  );
}
export const issueBody = (patch = false) =>
  validate("body", {
    title: patch ? text("title", 160).optional() : text("title", 160),
    description: patch
      ? text("description", 5000).optional()
      : text("description", 5000),
    ...enums(body),
  });
export const filters = validate("query", {
  ...enums(query),
  search: query("search")
    .optional()
    .isString()
    .bail()
    .trim()
    .isLength({ max: 100 }),
  sort: query("sort")
    .optional()
    .isString()
    .bail()
    .isIn(["createdAt", "priority"]),
  order: query("order").optional().isString().bail().isIn(["asc", "desc"]),
  page: query("page")
    .optional()
    .isString()
    .bail()
    .isInt({ min: 1, max: 100000 })
    .toInt(),
  limit: query("limit")
    .optional()
    .isString()
    .bail()
    .isInt({ min: 1, max: 100 })
    .toInt(),
});
export const validId = [
  param("id").isMongoId(),
  (req, res, next) =>
    validationResult(req).isEmpty()
      ? next()
      : fail(res, 400, "Invalid issue ID"),
];
