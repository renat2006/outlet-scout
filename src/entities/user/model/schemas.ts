import { z } from "zod";

const singleParam = (value: unknown) => (Array.isArray(value) ? value[0] : value);

export const teamUserFiltersSchema = z.object({
  q: z
    .preprocess((value) => {
      const first = singleParam(value);
      return typeof first === "string" && first.trim() === "" ? undefined : first;
    }, z.string().trim().max(100).optional())
    .catch(undefined),
  role: z.preprocess(singleParam, z.enum(["agent", "admin"]).optional()).catch(undefined),
  status: z.preprocess(singleParam, z.enum(["active", "blocked"]).optional()).catch(undefined),
});
