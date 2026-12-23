const { z } = require("zod");

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z
          .number({ required_error: "معرف المنتج مطلوب" })
          .int()
          .positive("معرف المنتج غير صالح"),
        quantity: z
          .number({ required_error: "الكمية مطلوبة" })
          .int("الكمية يجب أن تكون عدداً صحيحاً")
          .positive("الكمية يجب أن تكون أكبر من صفر"),
      }),
    )
    .min(1, "يجب إضافة منتج واحد على الأقل"),
  payment_method: z.enum(["cash", "bankak"], {
    required_error: "طريقة الدفع مطلوبة",
    invalid_type_error: "طريقة الدفع غير صالحة",
  }),
  payment_reference: z.string().nullish(),
  discount: z
    .number()
    .min(0, "الخصم يجب أن يكون صفر أو أكثر")
    .optional()
    .default(0),
  tax: z
    .number()
    .min(0, "الضريبة يجب أن تكون صفر أو أكثر")
    .optional()
    .default(0),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "preparing", "ready", "completed", "cancelled"], {
    required_error: "حالة الطلب مطلوبة",
    invalid_type_error: "حالة الطلب غير صالحة",
  }),
});

const orderQuerySchema = z.object({
  search: z.string().optional(),
  status: z.preprocess(
    (val) =>
      val === "" || val === "all" || val === undefined ? undefined : val,
    z
      .enum(["pending", "preparing", "ready", "completed", "cancelled"], {
        invalid_type_error: "حالة الطلب غير صالحة",
      })
      .optional(),
  ),
  payment_method: z.preprocess(
    (val) =>
      val === "" || val === "all" || val === undefined ? undefined : val,
    z
      .enum(["cash", "bankak"], {
        invalid_type_error: "طريقة الدفع غير صالحة",
      })
      .optional(),
  ),
  date_from: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.string().optional(),
  ),
  date_to: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.string().optional(),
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
    (val) => (val === "" || val === undefined ? 20 : val),
    z.coerce
      .number()
      .int("الحد يجب أن يكون رقماً صحيحاً")
      .positive("الحد يجب أن يكون أكبر من صفر")
      .max(100, "الحد الأقصى للنتائج 100")
      .default(20),
  ),
});

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema,
  orderQuerySchema,
};
