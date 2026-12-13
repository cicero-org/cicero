'use client';
import { useState, FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { MorphButton } from '@/components/auth/morph-button';
import { authClient } from '@/lib/auth-client';
import { safeNextPath } from '@/lib/auth-redirect';

export function OAuthLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const searchParams = useSearchParams();
  const callbackURL = safeNextPath(searchParams.get('next'));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL,
      });
    } catch (error) {
      console.error(error);
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <MorphButton
        text="Continue with Google"
        variant="outline"
        icon="google"
        type="submit"
        isLoginButton
        isLoading={isLoading}
      />
    </form>
  );
}
