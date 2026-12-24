import { z } from "zod";

export const itemsSchema = z
  .array(z.object({ id: z.string().describe("Product id, for example dew-drop"), quantity: z.number().int().min(1).max(20) }))
  .min(1)
  .max(10);

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(120),
  phone: z.string().trim().min(7).max(20),
  address: z.string().trim().min(8).max(240).describe("Full delivery address with city and state"),
});
