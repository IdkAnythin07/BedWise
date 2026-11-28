import { notFound } from "next/navigation";
import { StyleguideShowcase } from "./styleguide-showcase";

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <StyleguideShowcase />;
}
