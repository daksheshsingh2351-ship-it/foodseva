import { useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase/firebaseClient";
import {
  cancelClaimInFirestore,
  checkInClaimInFirestore,
  createFoodListingInFirestore,
  createUserProfile,
  fetchUserProfile,
  rejectTempClaimInFirestore,
  reserveFoodPortionsInFirestore,
  seedSampleDonorListingsInFirestore,
  subscribeActiveListings,
  subscribeAllUsersForAdmin,
  subscribeClaimerClaims,
  subscribeDonorClaims,
  subscribeDonorListings,
  subscribeDonorStats,
  transferClaimInFirestore,
  updateDonorListingInFirestore,
  updateUserTrustStatusInFirestore,
  verifyPickupCodeInFirestore,
} from "./services/firestoreService";
import type {
  ClaimRecord,
  DonorStat,
  FoodListing,
  ListingDraftInput,
  UserProfile,
  UserRole,
} from "./types/secondserve";
import {
  cancelInDemoWorld,
  createDemoListing,
  createInitialDemoWorld,
  reserveInDemoWorld,
  verifyInDemoWorld,
  type DemoAccountPreset,
  type DemoWorldState,
} from "./services/demoStore";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LandingPage } from "./components/LandingPage";
import { AuthModal } from "./components/AuthModal";
import { AppShell, type AppSection } from "./components/AppShell";
import { ClaimerFeedView, type VoiceFeedFilterPatch } from "./components/ClaimerFeedView";
import { ClaimerClaimsView } from "./components/ClaimerClaimsView";
import { DonorCreateListingView } from "./components/DonorCreateListingView";
import { DonorListingsView } from "./components/DonorListingsView";
import { DonorVerifyPickupView } from "./components/DonorVerifyPickupView";
import { ImpactDashboardView } from "./components/ImpactDashboardView";
import { MumbaiMap3DView } from "./components/MumbaiMap3DView";
import { AdminTrustConsoleView } from "./components/AdminTrustConsoleView";
import { VoiceAgentDrawer } from "./components/VoiceAgentDrawer";
import { PwaInstallBanner } from "./components/PwaInstallBanner";
import { computeImpactSummary } from "./utils/rescueEngine";
import type { AppLanguage } from "./utils/i18n";
import type { VoiceAction, VoiceSummaryContext } from "./utils/voiceAgent";

function SecondServeApp() {
  // Firebase Auth Gate
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [pendingRole, setPendingRole] = useState<UserRole>(() => {
    if (typeof window === "undefined") return "claimer";
    return window.sessionStorage.getItem("secondserve_pending_role") === "donor"
      ? "donor"
      : "claimer";
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [demoUser, setDemoUser] = useState<UserProfile | null>(null);
  const [demoWorld, setDemoWorld] = useState<DemoWorldState>(() => createInitialDemoWorld());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Navigation, Language & Voice Agent state
  const [activeSection, setActiveSection] = useState<AppSection>("feed");
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [voiceFilter, setVoiceFilter] = useState<VoiceFeedFilterPatch | null>(null);
  const [voiceDraftMessage, setVoiceDraftMessage] = useState<string | null>(null);
  const [voiceCode, setVoiceCode] = useState<string | null>(null);

  // Live Firestore collections (only subscribed when authenticated + profile loaded)
  const [activeListings, setActiveListings] = useState<FoodListing[]>([]);
  const [donorListings, setDonorListings] = useState<FoodListing[]>([]);
  const [claimerClaims, setClaimerClaims] = useState<ClaimRecord[]>([]);
  const [donorClaims, setDonorClaims] = useState<ClaimRecord[]>([]);
  const [donorStats, setDonorStats] = useState<DonorStat[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      const msg = err instanceof Error ? err.message : "Google sign-in redirect failed.";
      setAuthError(msg);
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      setAuthNotice(null);

      if (!user) {
        setEmailVerified(false);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setEmailVerified(user.emailVerified);
      if (!user.emailVerified) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      try {
        const existing = await fetchUserProfile(user.uid);
        setProfile(existing);
        if (existing) {
          setAuthModalOpen(false);
          setActiveSection(
            existing.role === "admin"
              ? "admin-console"
              : existing.role === "donor"
                ? "my-listings"
                : "feed",
          );
        }
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Live Firestore subscriptions gated on authReady, emailVerified & profile
  useEffect(() => {
    if (!authReady || !firebaseUser || !emailVerified || !profile) {
      return;
    }

    setDataLoading(true);
    const uid = profile.uid;
    const role = profile.role;
    const unsubs: Array<() => void> = [];

    const onError = (err: Error) => {
      setAsyncError(err);
    };

    unsubs.push(
      subscribeActiveListings((items) => {
        setActiveListings(items);
        setDataLoading(false);
      }, onError),
    );

    unsubs.push(subscribeDonorStats(setDonorStats, onError));

    if (role === "admin") {
      unsubs.push(subscribeAllUsersForAdmin(setAdminUsers, onError));
    } else if (role === "donor") {
      unsubs.push(subscribeDonorListings(uid, setDonorListings, onError));
      unsubs.push(subscribeDonorClaims(uid, setDonorClaims, onError));
    } else {
      unsubs.push(subscribeClaimerClaims(uid, setClaimerClaims, onError));
    }

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, firebaseUser, emailVerified, profile]);

  const formatFirebaseAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "auth/unauthorized-domain") {
      const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
      return `Google Sign-In is not authorized for "${host}" in Firebase Console (project bamboo-rock-qv4kj). Use Email & Password sign-in below, or add "${host}" to Firebase Authentication → Settings → Authorized domains.`;
    }
    if (code === "auth/popup-closed-by-user") {
      return "Sign-in window was closed before completing authentication.";
    }
    if (code === "auth/email-already-in-use") {
      return "An account with this email already exists. Switch to Sign In instead.";
    }
    if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
      return "Invalid email or password. Please check your credentials and try again.";
    }
    if (code === "auth/weak-password") {
      return "Password must be at least 6 characters.";
    }
    if (code === "auth/operation-not-allowed") {
      return "This sign-in provider is not enabled in Firebase Console → Authentication → Sign-in method.";
    }
    return err instanceof Error ? err.message : "Authentication could not be completed.";
  };

  const handleSelectAuthRole = (role: UserRole) => {
    setPendingRole(role);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("secondserve_pending_role", role);
    }
  };

  const handleGoogleSignIn = async (role: UserRole) => {
    handleSelectAuthRole(role);
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      if (code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setAuthError(formatFirebaseAuthError(redirectErr));
          return;
        }
      }
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignIn = async (
    email: string,
    password: string,
    role: UserRole,
  ) => {
    handleSelectAuthRole(role);
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setAuthNotice("Please verify your email address using the link sent to your inbox.");
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignUp = async (params: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
  }) => {
    handleSelectAuthRole(params.role);
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password,
      );
      if (params.displayName.trim()) {
        await updateProfile(cred.user, { displayName: params.displayName.trim() });
      }
      await sendEmailVerification(cred.user);
      setAuthNotice(
        `Verification email sent to ${params.email.trim()} for your ${
          params.role === "donor" ? "Donor" : "User (Food Claimer)"
        } account. Verify your email, then click "I've verified my email".`,
      );
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCheckEmailVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setEmailVerified(refreshed.emailVerified);
      if (!refreshed.emailVerified) {
        setAuthError("Email is not verified yet. Please click the verification link in your inbox first.");
        return;
      }
      setProfileLoading(true);
      const existing = await fetchUserProfile(refreshed.uid);
      setProfile(existing);
      if (existing) {
        setActiveSection(existing.role === "donor" ? "my-listings" : "feed");
      }
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setProfileLoading(false);
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice(`Verification link re-sent to ${auth.currentUser.email ?? "your email"}.`);
    } catch (err) {
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteOnboarding = async (data: {
    displayName: string;
    organization: string;
    role: UserRole;
    darpanId?: string;
  }) => {
    if (!firebaseUser) return;
    const created = await createUserProfile({
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? "",
      displayName: data.displayName,
      organization: data.organization,
      role: data.role,
      darpanId: data.darpanId,
    });
    setProfile(created);
    setAuthModalOpen(false);
    setActiveSection(created.role === "donor" ? "create-listing" : "feed");
  };

  const handleDemoLogin = (preset: DemoAccountPreset) => {
    setDemoUser(preset.profile);
    setAuthModalOpen(false);
    setAuthError(null);
    setAuthNotice(null);
    setActiveSection(
      preset.profile.role === "admin"
        ? "admin-console"
        : preset.profile.role === "donor"
          ? "my-listings"
          : "feed",
    );
  };

  const handleSignOut = async () => {
    if (demoUser) {
      setDemoUser(null);
      setAuthModalOpen(false);
      return;
    }
    await signOut(auth);
    setProfile(null);
    setActiveListings([]);
    setDonorListings([]);
    setClaimerClaims([]);
    setDonorClaims([]);
    setDonorStats([]);
  };

  const isDemo = Boolean(demoUser);
  const currentActiveListings = isDemo ? demoWorld.listings : activeListings;
  const currentDonorStats = isDemo ? demoWorld.donorStats : donorStats;

  const impactSummary = useMemo(
    () => computeImpactSummary(currentDonorStats, currentActiveListings),
    [currentDonorStats, currentActiveListings],
  );

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-base font-bold text-[var(--color-text)] font-display">
            SecondServe
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">Loading workspace...</p>
        </div>
      </div>
    );
  }

  // Public Editorial Landing Page + Compact Login Popup Modal (FR-1)
  const isAuthenticatedWorkspace = Boolean(demoUser || (firebaseUser && emailVerified && profile));
  if (!isAuthenticatedWorkspace) {
    const authMode: "signin" | "verify-email" | "onboarding" = !firebaseUser
      ? "signin"
      : !emailVerified
        ? "verify-email"
        : "onboarding";

    const landingMealsCount =
      demoWorld.donorStats.reduce((sum, s) => sum + s.mealsCollected, 0) || 482;

    return (
      <>
        <LandingPage
          mealsRescuedCount={landingMealsCount}
          listings={demoWorld.listings}
          onOpenAuthModal={() => setAuthModalOpen(true)}
        />
        <AuthModal
          open={authModalOpen || authMode !== "signin"}
          mode={authMode}
          selectedPortal={pendingRole}
          onSelectPortal={handleSelectAuthRole}
          initialDisplayName={firebaseUser?.displayName ?? ""}
          userEmail={firebaseUser?.email}
          loading={authLoading}
          error={authError}
          notice={authNotice}
          onClose={() => setAuthModalOpen(false)}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onCheckEmailVerification={handleCheckEmailVerification}
          onResendVerification={handleResendVerification}
          onCompleteOnboarding={handleCompleteOnboarding}
          onSignOut={handleSignOut}
          onDemoLogin={handleDemoLogin}
        />
        <PwaInstallBanner />
      </>
    );
  }

  const activeUser: UserProfile = demoUser ?? profile!;
  const currentDonorListings = isDemo
    ? demoWorld.listings.filter((l) => l.donorId === activeUser.uid)
    : donorListings;
  const currentClaimerClaims = isDemo
    ? demoWorld.claims.filter((c) => c.claimerId === activeUser.uid)
    : claimerClaims;
  const currentDonorClaims = isDemo
    ? demoWorld.claims.filter((c) => c.donorId === activeUser.uid)
    : donorClaims;
  const currentAdminUsers = isDemo ? demoWorld.users : adminUsers;

  const voiceSummaryContext: VoiceSummaryContext = {
    role: activeUser.role,
    activeListingsCount: impactSummary.activeListingsCount,
    portionsAvailable: impactSummary.portionsAvailableNow,
    activeClaimsCount: currentClaimerClaims.filter((c) => c.status === "reserved").length,
    mealsCollected: impactSummary.mealsCollected,
  };

  const handleVoiceAction = (action: VoiceAction) => {
    switch (action.type) {
      case "navigate":
        setActiveSection(action.section);
        break;
      case "search_feed":
        setActiveSection("feed");
        setVoiceFilter({ searchQuery: action.query, nonce: Date.now() });
        break;
      case "filter_category":
        setActiveSection("feed");
        setVoiceFilter({ category: action.category, nonce: Date.now() });
        break;
      case "clear_filters":
        setActiveSection("feed");
        setVoiceFilter({ clear: true, nonce: Date.now() });
        break;
      case "draft_listing":
        setActiveSection("create-listing");
        setVoiceDraftMessage(action.message);
        break;
      case "verify_code":
        setActiveSection("verify-pickup");
        setVoiceCode(action.code);
        break;
      case "sign_out":
        void handleSignOut();
        break;
      default:
        break;
    }
  };

  const handlePublishListing = async (
    draft: ListingDraftInput,
    aiAssisted: boolean,
  ) => {
    if (isDemo) {
      setDemoWorld((prev) => createDemoListing(prev, activeUser, draft, aiAssisted));
      return;
    }
    await createFoodListingInFirestore({
      donor: activeUser,
      draft,
      aiAssisted,
    });
  };

  const handleReserve = async (listingId: string, quantity: number) => {
    if (isDemo) {
      const res = reserveInDemoWorld(demoWorld, listingId, activeUser, quantity);
      setDemoWorld(res.world);
      return res.claim;
    }
    return reserveFoodPortionsInFirestore({
      listingId,
      claimer: activeUser,
      requestedQuantity: quantity,
    });
  };

  const handleCancelClaim = async (claim: ClaimRecord) => {
    if (isDemo) {
      setDemoWorld((prev) => cancelInDemoWorld(prev, claim.claimId, activeUser.uid));
      return;
    }
    await cancelClaimInFirestore({
      claimId: claim.claimId,
      listingId: claim.listingId,
      claimerId: activeUser.uid,
    });
  };

  const handleVerifyPickupCode = async (rawCode: string, adjustedQuantity?: number) => {
    if (isDemo) {
      const res = verifyInDemoWorld(demoWorld, activeUser, rawCode, adjustedQuantity);
      setDemoWorld(res.world);
      return res.claim;
    }
    const res = await verifyPickupCodeInFirestore({
      donor: activeUser,
      rawCode,
      adjustedQuantity,
    });
    return res.claim;
  };

  const handleUpdateListing: Parameters<typeof DonorListingsView>[0]["onUpdateListing"] =
    async (listingId, updates) => {
      if (isDemo) {
        setDemoWorld((prev) => ({
          ...prev,
          listings: prev.listings.map((l) =>
            l.listingId === listingId
              ? { ...l, ...updates, updatedAtMs: Date.now() }
              : l,
          ),
        }));
        return;
      }
      await updateDonorListingInFirestore({ listingId, updates });
    };

  return (
    <AppShell
      user={activeUser}
      activeSection={activeSection}
      language={language}
      onChangeLanguage={setLanguage}
      onNavigate={setActiveSection}
      onSignOut={handleSignOut}
    >
      {activeSection === "feed" &&
        (activeUser.role === "claimer" || activeUser.role === "ngo") && (
          <ClaimerFeedView
            listings={
              activeUser.role === "claimer"
                ? currentActiveListings.filter((l) => l.venueMode !== "enterprise_bulk")
                : currentActiveListings
            }
            loading={!isDemo && dataLoading}
            language={language}
            voiceFilter={voiceFilter}
            onReserve={handleReserve}
            onGoToClaims={() => setActiveSection("my-claims")}
          />
        )}

      {activeSection === "map" && (
        <MumbaiMap3DView
          listings={currentActiveListings}
          role={activeUser.role}
          onSelectListing={() =>
            setActiveSection(activeUser.role === "admin" ? "impact" : "feed")
          }
        />
      )}

      {activeSection === "my-claims" &&
        (activeUser.role === "claimer" || activeUser.role === "ngo") && (
          <ClaimerClaimsView
            claims={currentClaimerClaims}
            role={activeUser.role}
            loading={!isDemo && dataLoading}
            onCancelClaim={handleCancelClaim}
            onCheckInClaim={(claimId) => {
              if (isDemo) {
                setDemoWorld((prev) => ({
                  ...prev,
                  claims: prev.claims.map((c) =>
                    c.claimId === claimId ? { ...c, checkedInAtMs: Date.now() } : c,
                  ),
                }));
                return;
              }
              void checkInClaimInFirestore(claimId);
            }}
            onTransferClaim={(claimId, recipientName) => {
              if (isDemo) {
                setDemoWorld((prev) => ({
                  ...prev,
                  claims: prev.claims.map((c) =>
                    c.claimId === claimId ? { ...c, transferredTo: recipientName } : c,
                  ),
                }));
                return;
              }
              void transferClaimInFirestore(claimId, recipientName);
            }}
            onRejectTempClaim={(claimId, tempC) => {
              if (isDemo) {
                setDemoWorld((prev) => ({
                  ...prev,
                  claims: prev.claims.map((c) =>
                    c.claimId === claimId
                      ? { ...c, status: "rejected_temp", arrivalTempC: tempC }
                      : c,
                  ),
                }));
                return;
              }
              void rejectTempClaimInFirestore(claimId, tempC);
            }}
            onGoToFeed={() => setActiveSection("feed")}
          />
        )}

      {activeSection === "create-listing" && activeUser.role === "donor" && (
        <DonorCreateListingView
          defaultLocation={activeUser.organization}
          voiceDraftMessage={voiceDraftMessage}
          onConsumeVoiceDraft={() => setVoiceDraftMessage(null)}
          onPublish={handlePublishListing}
          onPublishedNavigate={() => setActiveSection("my-listings")}
        />
      )}

      {activeSection === "my-listings" && activeUser.role === "donor" && (
        <DonorListingsView
          listings={currentDonorListings}
          loading={!isDemo && dataLoading}
          onCreateNew={() => setActiveSection("create-listing")}
          onUpdateListing={handleUpdateListing}
          onSeedSamples={
            isDemo ? undefined : () => seedSampleDonorListingsInFirestore(activeUser)
          }
        />
      )}

      {activeSection === "verify-pickup" && activeUser.role === "donor" && (
        <DonorVerifyPickupView
          donorClaims={currentDonorClaims}
          loading={!isDemo && dataLoading}
          voiceCode={voiceCode}
          onConsumeVoiceCode={() => setVoiceCode(null)}
          onVerifyCode={handleVerifyPickupCode}
        />
      )}

      {activeSection === "admin-console" && activeUser.role === "admin" && (
        <AdminTrustConsoleView
          users={currentAdminUsers}
          listings={currentActiveListings}
          loading={!isDemo && dataLoading}
          onApproveOrg={async (uid, approved) => {
            if (isDemo) {
              setDemoWorld((prev) => ({
                ...prev,
                users: prev.users.map((u) =>
                  u.uid === uid ? { ...u, verifiedOrg: approved } : u,
                ),
              }));
              return;
            }
            await updateUserTrustStatusInFirestore({ uid, verifiedOrg: approved });
          }}
          onSuspendUser={async (uid, suspended) => {
            if (isDemo) {
              setDemoWorld((prev) => ({
                ...prev,
                users: prev.users.map((u) =>
                  u.uid === uid ? { ...u, suspended } : u,
                ),
              }));
              return;
            }
            await updateUserTrustStatusInFirestore({ uid, suspended });
          }}
        />
      )}

      {activeSection === "impact" && (
        <ImpactDashboardView
          donorStats={currentDonorStats}
          listings={currentActiveListings}
          loading={!isDemo && dataLoading}
        />
      )}

      <VoiceAgentDrawer
        role={activeUser.role}
        summaryContext={voiceSummaryContext}
        onExecuteAction={handleVoiceAction}
      />
      <PwaInstallBanner />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SecondServeApp />
    </ErrorBoundary>
  );
}
