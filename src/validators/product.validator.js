const { z } = require("zod");

const createProductSchema = z.object({
  name: z
    .string({ required_error: "اسم المنتج مطلوب" })
    .min(1, "اسم المنتج مطلوب")
    .max(200, "اسم المنتج طويل جداً"),
  description: z.string().max(1000, "الوصف طويل جداً").optional().nullable(),
  price: z
    .number({
      required_error: "السعر مطلوب",
      invalid_type_error: "السعر يجب أن يكون رقماً",
    })
    .min(0, "السعر يجب أن يكون صفر أو أكثر"),
  image_url: z.string().optional().nullable(),
  category_id: z
    .number({ invalid_type_error: "التصنيف يجب أن يكون رقماً" })
    .int("التصنيف يجب أن يكون رقماً صحيحاً")
    .positive("التصنيف غير صالح")
    .optional()
    .nullable(),
  is_available: z.boolean().optional().default(true),
});

const updateProductSchema = createProductSchema.partial();

const productQuerySchema = z.object({
  search: z.string().optional(),
  category_id: z.preprocess(
    (val) =>
      val === "" || val === undefined || val === null ? undefined : val,
    z.coerce
      .number()
      .int("معرف التصنيف يجب أن يكون رقماً صحيحاً")
      .positive("معرف التصنيف غير صالح")
      .optional(),
  ),
  is_available: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.union([z.enum(["true", "false"]), z.boolean()]).optional(),
  ),
  page: z.preprocess(
    (val) => (val === "" || val === undefined ? 1 : val),
    z.coerce
      .number()
      .int("رقم الصفحة يجب أن يكون رقماً صحيحاً")
      .positive("رقم الصفحة يجب أن يكون أكبر من صفر")
      .default(1),
  ),
  limit: z.preprocess(
    (val) => (val === "" || val === undefined ? 50 : val),
    z.coerce
      .number()
      .int("الحد يجب أن يكون رقماً صحيحاً")
      .positive("الحد يجب أن يكون أكبر من صفر")
      .max(100, "الحد الأقصى للنتائج 100")
      .default(50),
  ),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
};
