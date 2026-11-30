import { notFound } from "next/navigation";
import { pageTitle } from "@/i18n/server";

// Always a 404, so there is no navigation to make instant: skip the dev-time instant validation.
export const instant = false;

// The route's own title is the 404 title too, so it doesn't fall back to the bare app name after hydration.
export const generateMetadata = pageTitle("notFound.title");

// Any address that matches no page lands here (inside the [lang] root layout), so the 404 is translated.
export default function CatchAll() {
  notFound();
}
