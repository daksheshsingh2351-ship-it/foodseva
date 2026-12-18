import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase/firebaseClient";
import {
  cancelClaimInFirestore,
  createFoodListingInFirestore,
  createUserProfile,
  fetchUserProfile,
  reserveFoodPortionsInFirestore,
  seedSampleDonorListingsInFirestore,
  subscribeActiveListings,
  subscribeClaimerClaims,
  subscribeDonorClaims,
  subscribeDonorListings,
  subscribeDonorStats,
  updateDonorListingInFirestore,
  verifyPickupCodeInFirestore,
} from "./services/firestoreService";
import {
  cancelClaimInSandbox,
  createListingInSandbox,
  loadSandboxState,
  reserveInSandbox,
  resetSandboxState,
  saveSandboxState,
  verifyPickupInSandbox,
  type SandboxState,
} from "./services/sandboxStore";
import type {
  ClaimRecord,
  DonorStat,
  FoodListing,
  ListingDraftInput,
  UserProfile,
  UserRole,
} from "./types/secondserve";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AuthOnboardingView } from "./components/AuthOnboardingView";
import { AppShell, type AppSection } from "./components/AppShell";
import { ClaimerFeedView } from "./components/ClaimerFeedView";
import { ClaimerClaimsView } from "./components/ClaimerClaimsView";
import { DonorCreateListingView } from "./components/DonorCreateListingView";
import { DonorListingsView } from "./components/DonorListingsView";
import { DonorVerifyPickupView } from "./components/DonorVerifyPickupView";
import { ImpactDashboardView } from "./components/ImpactDashboardView";

function getInitialSandboxFlag(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("autostart") === "1" || params.get("demo") === "1";
}

function SecondServeApp() {
  // Firebase Auth Gate
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Local Sandbox mode for previewing without Google OAuth credentials
  const [isSandbox, setIsSandbox] = useState<boolean>(getInitialSandboxFlag);
  const [sandbox, setSandbox] = useState<SandboxState>(() => loadSandboxState());

  // Navigation
  const [activeSection, setActiveSection] = useState<AppSection>("feed");

  // Live Firestore collections (only subscribed when authenticated + profile loaded)
  const [activeListings, setActiveListings] = useState<FoodListing[]>([]);
  const [donorListings, setDonorListings] = useState<FoodListing[]>([]);
  const [claimerClaims, setClaimerClaims] = useState<ClaimRecord[]>([]);
  const [donorClaims, setDonorClaims] = useState<ClaimRecord[]>([]);
  const [donorStats, setDonorStats] = useState<DonorStat[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setIsSandbox(false);
      setProfileLoading(true);
      try {
        const existing = await fetchUserProfile(user.uid);
        setProfile(existing);
        if (existing) {
          setActiveSection(existing.role === "donor" ? "my-listings" : "feed");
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

  // Live Firestore subscriptions gated on authReady & profile
  useEffect(() => {
    if (!authReady || !firebaseUser || !profile || isSandbox) {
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

    if (role === "donor") {
      unsubs.push(subscribeDonorListings(uid, setDonorListings, onError));
      unsubs.push(subscribeDonorClaims(uid, setDonorClaims, onError));
    } else {
      unsubs.push(subscribeClaimerClaims(uid, setClaimerClaims, onError));
    }

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, firebaseUser, profile, isSandbox]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Google sign-in could not be completed.";
      setAuthError(
        msg.includes("popup-closed")
          ? "Sign-in window was closed before completing authentication."
          : msg,
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteOnboarding = async (data: {
    displayName: string;
    organization: string;
    role: UserRole;
  }) => {
    if (!firebaseUser) return;
    const created = await createUserProfile({
      uid: firebaseUser.uid,
      email: firebaseUser.email ?? "",
      displayName: data.displayName,
      organization: data.organization,
      role: data.role,
    });
    setProfile(created);
    setActiveSection(created.role === "donor" ? "create-listing" : "feed");
  };

  const handleSignOut = async () => {
    if (isSandbox) {
      setIsSandbox(false);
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

  const handleEnterSandbox = () => {
    const loaded = loadSandboxState();
    setSandbox(loaded);
    setIsSandbox(true);
    setActiveSection(loaded.activeRole === "donor" ? "create-listing" : "feed");
  };

  const handleSwitchSandboxRole = (role: UserRole) => {
    const updated: SandboxState = { ...sandbox, activeRole: role };
    saveSandboxState(updated);
    setSandbox(updated);
    setActiveSection(role === "donor" ? "my-listings" : "feed");
  };

  const handleResetSandbox = () => {
    const fresh = resetSandboxState();
    setSandbox(fresh);
    setActiveSection(fresh.activeRole === "donor" ? "my-listings" : "feed");
  };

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

  // Unauthenticated (and not in sandbox) -> Welcome & Google Sign-In
  if (!isSandbox && !firebaseUser) {
    return (
      <AuthOnboardingView
        mode="signin"
        loading={authLoading}
        error={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onEnterSandbox={handleEnterSandbox}
        onCompleteOnboarding={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  }

  // Signed in with Google, awaiting first-time role onboarding
  if (!isSandbox && firebaseUser && !profile) {
    return (
      <AuthOnboardingView
        mode="onboarding"
        initialDisplayName={firebaseUser.displayName ?? ""}
        userEmail={firebaseUser.email}
        error={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onEnterSandbox={handleEnterSandbox}
        onCompleteOnboarding={handleCompleteOnboarding}
        onSignOut={handleSignOut}
      />
    );
  }

  const activeUser: UserProfile = isSandbox
    ? sandbox.activeRole === "donor"
      ? sandbox.donorProfile
      : sandbox.claimerProfile
    : profile!;

  const currentFeedListings = isSandbox ? sandbox.listings : activeListings;
  const currentDonorListings = isSandbox
    ? sandbox.listings.filter((l) => l.donorId === sandbox.donorProfile.uid)
    : donorListings;
  const currentClaimerClaims = isSandbox
    ? sandbox.claims.filter((c) => c.claimerId === sandbox.claimerProfile.uid)
    : claimerClaims;
  const currentDonorClaims = isSandbox
    ? sandbox.claims.filter((c) => c.donorId === sandbox.donorProfile.uid)
    : donorClaims;
  const currentDonorStats = isSandbox ? sandbox.donorStats : donorStats;

  const handlePublishListing = async (
    draft: ListingDraftInput,
    aiAssisted: boolean,
  ) => {
    if (isSandbox) {
      const res = createListingInSandbox(sandbox, draft, aiAssisted);
      setSandbox(res.state);
      return;
    }
    await createFoodListingInFirestore({
      donor: activeUser,
      draft,
      aiAssisted,
    });
  };

  const handleReserve = async (listingId: string, quantity: number) => {
    if (isSandbox) {
      const res = reserveInSandbox(sandbox, listingId, quantity);
      setSandbox(res.state);
      return res.claim;
    }
    return reserveFoodPortionsInFirestore({
      listingId,
      claimer: activeUser,
      requestedQuantity: quantity,
    });
  };

  const handleCancelClaim = async (claim: ClaimRecord) => {
    if (isSandbox) {
      setSandbox(cancelClaimInSandbox(sandbox, claim.claimId));
      return;
    }
    await cancelClaimInFirestore({
      claimId: claim.claimId,
      listingId: claim.listingId,
      claimerId: activeUser.uid,
    });
  };

  const handleVerifyPickupCode = async (rawCode: string) => {
    if (isSandbox) {
      const res = verifyPickupInSandbox(sandbox, rawCode);
      setSandbox(res.state);
      return res.claim;
    }
    const res = await verifyPickupCodeInFirestore({
      donor: activeUser,
      rawCode,
    });
    return res.claim;
  };

  const handleUpdateListing: Parameters<typeof DonorListingsView>[0]["onUpdateListing"] =
    async (listingId, updates) => {
      if (isSandbox) {
        const next: SandboxState = {
          ...sandbox,
          listings: sandbox.listings.map((l) =>
            l.listingId === listingId
              ? { ...l, ...updates, updatedAtMs: Date.now() }
              : l,
          ),
        };
        saveSandboxState(next);
        setSandbox(next);
        return;
      }
      await updateDonorListingInFirestore({ listingId, updates });
    };

  return (
    <AppShell
      user={activeUser}
      activeSection={activeSection}
      onNavigate={setActiveSection}
      onSignOut={handleSignOut}
      isSandbox={isSandbox}
      onSwitchSandboxRole={isSandbox ? handleSwitchSandboxRole : undefined}
      onResetSandbox={isSandbox ? handleResetSandbox : undefined}
    >
      {activeSection === "feed" && activeUser.role === "claimer" && (
        <ClaimerFeedView
          listings={currentFeedListings}
          loading={!isSandbox && dataLoading}
          onReserve={handleReserve}
          onGoToClaims={() => setActiveSection("my-claims")}
        />
      )}

      {activeSection === "my-claims" && activeUser.role === "claimer" && (
        <ClaimerClaimsView
          claims={currentClaimerClaims}
          loading={!isSandbox && dataLoading}
          onCancelClaim={handleCancelClaim}
          onGoToFeed={() => setActiveSection("feed")}
        />
      )}

      {activeSection === "create-listing" && activeUser.role === "donor" && (
        <DonorCreateListingView
          defaultLocation={activeUser.organization}
          onPublish={handlePublishListing}
          onPublishedNavigate={() => setActiveSection("my-listings")}
        />
      )}

      {activeSection === "my-listings" && activeUser.role === "donor" && (
        <DonorListingsView
          listings={currentDonorListings}
          loading={!isSandbox && dataLoading}
          onCreateNew={() => setActiveSection("create-listing")}
          onUpdateListing={handleUpdateListing}
          onSeedSamples={
            isSandbox
              ? undefined
              : () => seedSampleDonorListingsInFirestore(activeUser)
          }
        />
      )}

      {activeSection === "verify-pickup" && activeUser.role === "donor" && (
        <DonorVerifyPickupView
          donorClaims={currentDonorClaims}
          loading={!isSandbox && dataLoading}
          onVerifyCode={handleVerifyPickupCode}
        />
      )}

      {activeSection === "impact" && (
        <ImpactDashboardView
          donorStats={currentDonorStats}
          listings={currentFeedListings}
          loading={!isSandbox && dataLoading}
        />
      )}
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
