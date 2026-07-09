import { Suspense } from "react";
import { InviteClient } from "./invite-client";

export default function InvitePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-cream" />}>
      <InviteClient />
    </Suspense>
  );
}
