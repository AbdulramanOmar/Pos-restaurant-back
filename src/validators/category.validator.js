const { z } = require("zod");

const createCategorySchema = z.object({
  name: z
    .string({ required_error: "اسم التصنيف مطلوب" })
    .min(1, "اسم التصنيف مطلوب")
    .max(100, "اسم التصنيف طويل جداً"),
});

const updateCategorySchema = createCategorySchema;

module.exports = { createCategorySchema, updateCategorySchema };
