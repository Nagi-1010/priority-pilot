import { notFound } from "next/navigation";

// Always a 404, so there is no navigation to make instant: skip the dev-time instant validation.
export const instant = false;

// Any address that matches no page lands here (inside the [lang] root layout), so the 404 is translated.
export default function CatchAll() {
  notFound();
}
