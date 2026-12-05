"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { WEB_APP_LOGIN_URL } from "@/lib/auth/authRedirect";

type Props = Omit<React.ComponentProps<typeof Link>, "href">;

// /app answers signed-out visitors (and search engine crawlers) with a redirect to
// the sign-in page, so link them straight there; signed-in users go to the app itself.
// Not prefetched: sign-in redirects to auth.surveyxdigital.com, and a background prefetch of a
// redirect to another site fails with errors in the console.
export default function WebAppLink(props: Props) {
  const { user } = useAuth();
  return <Link prefetch={false} {...props} href={user ? "/app" : WEB_APP_LOGIN_URL} />;
}
