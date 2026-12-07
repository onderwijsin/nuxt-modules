import { computed, readonly, type ComputedRef, type DeepReadonly, type Ref } from "vue";
import { useNuxtApp, useRequestFetch, useState } from "#app";
import { useRuntimeConfig } from "#imports";
import { attempt, isInteger, isRecord } from "@onderwijsin/nuxt-module-utils/shared";

import type { DirectusSessionSnapshot } from "../types";

/** Token-free session payload delivered to Directus authentication hooks. */
export type DirectusAuthSession = DeepReadonly<DirectusSessionSnapshot>;

/** Optional metadata forwarded with a Directus authentication mutation. */
export interface DirectusAuthRequestMeta {
  readonly turnstileToken?: string;
}

/** Credentials and optional names for Directus public registration. */
export interface DirectusUserRegistrationInput {
  readonly email: string;
  readonly password: string;
  readonly first_name?: string;
  readonly last_name?: string;
}

/** Client-safe authentication facade. Tokens remain exclusively in the httpOnly cookie. */
export interface DirectusAuthFacade {
  readonly _session: DeepReadonly<Ref<DirectusSessionSnapshot | null>>;
  readonly isAuthenticated: DeepReadonly<ComputedRef<boolean>>;
  readonly userId: DeepReadonly<ComputedRef<string | undefined>>;
  readonly magicLinksEnabled: boolean;
  readonly userRegistrationEnabled: boolean;
  readonly requiresTfaSetup: DeepReadonly<ComputedRef<boolean>>;
  readonly login: (
    input: { email: string; password: string; otp?: string },
    meta?: DirectusAuthRequestMeta
  ) => Promise<void>;
  readonly refresh: () => Promise<void>;
  readonly logout: () => Promise<void>;
  readonly passwordRequest: (email: string, meta?: DirectusAuthRequestMeta) => Promise<void>;
  readonly passwordReset: (token: string, password: string) => Promise<void>;
  readonly acceptInvite: (token: string, password: string) => Promise<void>;
  readonly requestMagicLink: (email: string, meta?: DirectusAuthRequestMeta) => Promise<void>;
  readonly redeemMagicLink: (token: string, otp?: string) => Promise<void>;
  readonly registerUser: (
    input: DirectusUserRegistrationInput,
    meta?: DirectusAuthRequestMeta
  ) => Promise<void>;
  readonly verifyRegisteredUser: (token: string) => Promise<void>;
}

/**
 * Provides a reactive view of the server-owned Directus session.
 * @returns The client-safe authentication facade.
 */
export function useDirectusAuth(): DirectusAuthFacade {
  const nuxtApp = useNuxtApp();
  const requestFetch = useRequestFetch();
  const runtimeConfig = useRuntimeConfig();
  const { magicLinks, enableUserRegistration } = runtimeConfig.public.directusClient.auth;
  const magicLinksEnabled = magicLinks.enabled;
  const session = useState<DirectusSessionSnapshot | null>("directus:session", () => null);
  const setSession = (value: DirectusSessionSnapshot | null): void => {
    session.value = value;
  };
  const emit = async (
    name: keyof DirectusAuthHooks,
    callback: () => Promise<void>
  ): Promise<void> => {
    const result = await attempt(callback);
    if (result.error !== null)
      console.error(`Directus authentication hook failed: ${name}`, result.error);
  };
  const sessionView = readonly(session);
  const authenticatedView = readonly(computed(() => session.value !== null));
  const userIdView = readonly(computed(() => session.value?.userId));
  const requiresTfaSetupView = readonly(computed(() => session.value?.requiresTfaSetup ?? false));

  /**
   * Authenticates a user with Directus credentials.
   * @param input - Directus login credentials.
   * @param meta - Optional browser authentication metadata.
   */
  const login = async (
    input: { email: string; password: string; otp?: string },
    meta?: DirectusAuthRequestMeta
  ): Promise<void> => {
    const value = await requestFetch<DirectusSessionSnapshot>("/_directus/auth/login", {
      method: "POST",
      body: input,
      headers: meta?.turnstileToken ? { "x-turnstile-token": meta.turnstileToken } : undefined
    });
    setSession(value);
    await emit("directus:auth:login", () =>
      Promise.resolve(nuxtApp.callHook("directus:auth:login", readonly(value)))
    );
  };

  /** Refreshes the current Directus session. */
  const refresh = async (): Promise<void> => {
    const result = await attempt(async () => {
      const value = await requestFetch<DirectusSessionSnapshot>("/_directus/auth/refresh", {
        method: "POST"
      });
      setSession(value);
      await emit("directus:auth:refresh", () =>
        Promise.resolve(nuxtApp.callHook("directus:auth:refresh", readonly(value)))
      );
    });
    if (result.error !== null) {
      if (
        isRecord(result.error) &&
        isInteger(result.error.statusCode) &&
        result.error.statusCode === 503
      )
        throw result.error;
      const previousUserId = session.value?.userId ?? null;
      setSession(null);
      await emit("directus:auth:invalidated", () =>
        Promise.resolve(nuxtApp.callHook("directus:auth:invalidated", previousUserId))
      );
      throw result.error;
    }
  };

  /** Logs out the current Directus user. */
  const logout = async (): Promise<void> => {
    const previousUserId = session.value?.userId ?? null;

    const result = await attempt(async () => {
      await requestFetch("/_directus/auth/logout", { method: "POST" });
    });
    setSession(null);
    await emit("directus:auth:logout", () =>
      Promise.resolve(nuxtApp.callHook("directus:auth:logout", previousUserId))
    );
    if (result.error !== null) throw result.error;
  };

  /**
   * Sends a Directus password-reset email.
   * @param email - Email address receiving the reset link.
   * @param meta - Optional browser authentication metadata.
   */
  const passwordRequest = async (email: string, meta?: DirectusAuthRequestMeta): Promise<void> => {
    await requestFetch("/_directus/auth/password-request", {
      method: "POST",
      body: { email },
      headers: meta?.turnstileToken ? { "x-turnstile-token": meta.turnstileToken } : undefined
    });
  };

  /**
   * Resets a Directus password with a reset token.
   * @param token - Directus password-reset token.
   * @param password - New password.
   */
  const passwordReset = async (token: string, password: string): Promise<void> => {
    await requestFetch("/_directus/auth/password-reset", {
      method: "POST",
      body: { token, password }
    });
  };

  /**
   * Accepts a Directus invitation and sets the invitee's initial password.
   * @param token - Directus invitation token.
   * @param password - Initial password.
   */
  const acceptInvite = async (token: string, password: string): Promise<void> => {
    await requestFetch("/_directus/auth/accept-invite", {
      method: "POST",
      body: { inviteToken: token, password },
      redirect: "error",
      retry: 0
    });
  };

  /**
   * Requests a Directus magic-link email.
   * @param email - Email address receiving the magic link.
   * @param meta - Optional browser authentication metadata.
   */
  const requestMagicLink = async (email: string, meta?: DirectusAuthRequestMeta): Promise<void> => {
    if (!magicLinksEnabled) return;

    await requestFetch("/_directus/auth/magic-links/request", {
      method: "POST",
      body: { email },
      headers: meta?.turnstileToken ? { "x-turnstile-token": meta.turnstileToken } : undefined
    });
  };

  /**
   * Redeems a Directus magic link and establishes the session.
   * @param token - Magic-link token.
   * @param otp - Optional one-time password.
   */
  const redeemMagicLink = async (token: string, otp?: string): Promise<void> => {
    if (!magicLinksEnabled) return;

    const value = await requestFetch<DirectusSessionSnapshot>(
      "/_directus/auth/magic-links/redeem",
      {
        method: "POST",
        body: { magicLinkToken: token, ...(otp ? { otp } : {}) }
      }
    );
    setSession(value);
    await emit("directus:auth:login", () =>
      Promise.resolve(nuxtApp.callHook("directus:auth:login", readonly(value)))
    );
  };

  /**
   * Submits a public registration request to Directus.
   * @param input - New user credentials and optional names.
   * @param meta - Optional browser authentication metadata.
   */
  const registerUser = async (
    input: DirectusUserRegistrationInput,
    meta?: DirectusAuthRequestMeta
  ): Promise<void> => {
    if (!enableUserRegistration) return;

    await requestFetch("/_directus/auth/register-user", {
      method: "POST",
      body: input,
      headers: meta?.turnstileToken ? { "x-turnstile-token": meta.turnstileToken } : undefined,
      redirect: "error",
      retry: 0
    });
  };

  /**
   * Verifies a registered email with the token from the Directus verification link.
   * @param token - Emailed registration token.
   */
  const verifyRegisteredUser = async (token: string): Promise<void> => {
    if (!enableUserRegistration) return;

    await requestFetch("/_directus/auth/verify-registered-user", {
      method: "POST",
      body: { registrationToken: token },
      redirect: "error",
      retry: 0
    });
  };

  return {
    _session: sessionView,
    isAuthenticated: authenticatedView,
    userId: userIdView,
    magicLinksEnabled,
    userRegistrationEnabled: enableUserRegistration,
    requiresTfaSetup: requiresTfaSetupView,
    login,
    refresh,
    logout,
    passwordRequest,
    passwordReset,
    acceptInvite,
    requestMagicLink,
    redeemMagicLink,
    registerUser,
    verifyRegisteredUser
  };
}

/** Typed Nuxt app hooks emitted by the authentication facade. */
export interface DirectusAuthHooks {
  "directus:auth:login": (session: DirectusAuthSession) => void | Promise<void>;
  "directus:auth:refresh": (session: DirectusAuthSession) => void | Promise<void>;
  "directus:auth:logout": (userId: string | null) => void | Promise<void>;
  "directus:auth:invalidated": (userId: string | null) => void | Promise<void>;
}
