import { redirect } from "next/navigation";

export default function GardenRedirectPage() {
  redirect("/missing");
}
