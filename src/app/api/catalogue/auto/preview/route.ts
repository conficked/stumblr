import { z } from "zod";
import { runPreview } from "@/lib/catalogue/runPreview";
import { autoPublicationPost } from "../request";

export const POST = autoPublicationPost(z.strictObject({ requestedCap: z.int().min(1).max(20) }),
  (actor, { requestedCap }, request) => runPreview(actor, requestedCap, request.headers.get("x-stumblr-maintenance") === "1"));
