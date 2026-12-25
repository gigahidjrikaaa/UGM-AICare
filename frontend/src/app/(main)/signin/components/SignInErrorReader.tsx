"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export function SignInErrorReader({
  setError,
}: {
  setError: (error: string | null) => void;
}) {
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams?.get("error");
    if (error) {
      switch (error) {
        case "CredentialsSignin":
          setError("Invalid email or password. Please try again.");
          break;
        case "Configuration":
          setError("There was a problem signing you in. Please try again later.");
          break;
        default:
          setError("An unexpected error occurred. Please try again.");
      }
    }
  }, [searchParams, setError]);

  return null;
}
