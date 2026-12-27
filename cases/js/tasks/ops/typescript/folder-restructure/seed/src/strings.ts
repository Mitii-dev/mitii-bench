import { slug } from "../helpers/slug.js";

export function slugify(value: string): string {
  return slug(value);
}
