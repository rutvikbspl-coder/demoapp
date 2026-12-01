import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearAuthTokens,
  getStoredAccessToken,
  roamverlyApi,
  saveAuthTokens,
} from '../services/api';
import {
  connectRoamverlySocket,
  disconnectRoamverlySocket,
  joinConversationRoom,
} from '../services/socket';
import {
  ApartmentListing,
  BookingRecord,
  ConversationThread,
  NotificationItem,
  PaymentTransaction,
  ReviewItem,
  SavedCollection,
  UserAccount,
  UserRole,
} from '../types/models';
import {
  DEMO_ACCOUNTS,
  INITIAL_APARTMENTS,
  INITIAL_BOOKINGS,
  INITIAL_COLLECTIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_REVIEWS,
} from '../data/seed';
import { BrandMeta } from '../theme/tokens';
import {
  calculateCommissionPaise,
  calculateNights,
  formatInrFromPaise,
  getEachStayDate,
} from '../utils/format';

interface CreateBookingInput {
  apartmentId: string;
  unitId?: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  children: number;
  specialRequests?: string;
  promoCode?: string;
}

interface AppStateContextValue {
  appMode: 'demo' | 'live';
  setAppMode: (mode: 'demo' | 'live') => void;
  syncLiveData: (roleOverride?: UserRole) => Promise<void>;
  requestOtpLive: (email: string) => Promise<{ devOtpHint?: string }>;
  verifyOtpLive: (email: string, code: string, name?: string, city?: string) => Promise<void>;
  loginAdminLive: (email: string, password: string) => Promise<void>;
  currentUser: UserAccount | null;
  activeRole: UserRole;
  apartments: ApartmentListing[];
  bookings: BookingRecord[];
  payments: PaymentTransaction[];
  reviews: ReviewItem[];
  conversations: ConversationThread[];
  notifications: NotificationItem[];
  collections: SavedCollection[];
  savedIds: string[];
  zeroCommissionDemo: boolean;
  setZeroCommissionDemo: (val: boolean) => void;

  // Auth & Role
  loginAsDemoRole: (role: UserRole) => void;
  loginWithEmailOtp: (
    email: string,
    name?: string,
    city?: string,
    hostConfig?: { businessName: string; address: string; payoutBankLabel: string }
  ) => void;
  logout: () => void;
  resetDemoData: () => void;
  switchRole: (role: 'guest' | 'host') => void;
  becomeHost: (businessName: string, address: string, payoutBankLabel: string) => void;
  updateProfile: (patch: Partial<Pick<UserAccount, 'name' | 'phone' | 'city' | 'marketingOptIn' | 'pushOptIn'>>) => void;

  // Guest interactions
  toggleSaved: (apartmentId: string) => void;
  addToCollection: (collectionId: string, apartmentId: string) => void;
  removeFromCollection: (collectionId: string, apartmentId: string) => void;
  createCollection: (name: string) => void;
  createBooking: (input: CreateBookingInput) => BookingRecord;
  simulateRazorpayPayment: (
    bookingId: string,
    method: 'UPI' | 'Card' | 'NetBanking',
    outcome: 'captured' | 'pending' | 'failed'
  ) => void;
  requestGuestBookingChange: (bookingId: string, newCheckIn: string, newCheckOut: string, adults: number) => void;
  getCancelRefundPreviewPaise: (bookingId: string) => number;
  cancelGuestBooking: (bookingId: string) => void;
  submitGuestReview: (bookingId: string, rating: number, comment: string) => void;

  // Host interactions
  toggleListingStatus: (apartmentId: string) => { ok: boolean; reason?: string };
  saveListing: (listing: Partial<ApartmentListing> & { id?: string }) => ApartmentListing;
  toggleUnitStatus: (apartmentId: string, unitId: string) => void;
  addUnitToApartment: (apartmentId: string, unitCode: string, floor: string) => void;
  toggleCalendarDayBlock: (apartmentId: string, date: string) => void;
  updateApartmentRates: (
    apartmentId: string,
    nightlyPaise: number,
    weekendPaise: number,
    cleaningPaise: number,
    minNights: number
  ) => void;
  respondToBookingRequest: (bookingId: string, decision: 'accept' | 'decline') => void;
  assignUnitToBooking: (bookingId: string, unitId: string) => void;
  verifyCheckIn: (bookingId: string) => void;
  verifyCheckOut: (bookingId: string) => void;
  markNoShow: (bookingId: string) => void;
  createOfflineWalkInBooking: (input: {
    apartmentId: string;
    guestName: string;
    guestPhone: string;
    checkInDate: string;
    checkOutDate: string;
    grossAmountPaise: number;
  }) => BookingRecord;
  advanceDemoSettlementClock8h: (bookingId: string) => void;
  replyToReview: (reviewId: string, reply: string) => void;
  reportReview: (reviewId: string) => void;

  // Shared messaging & notifications
  sendMessage: (
    conversationId: string,
    text: string,
    attachmentLabel?: string,
    explicitRole?: 'guest' | 'host'
  ) => void;
  startConversationWithHost: (apartmentId: string) => string;
  startConversationForBooking: (bookingId: string) => string;
  markConversationRead: (conversationId: string, explicitRole?: 'guest' | 'host') => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (role: 'guest' | 'host') => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [appMode, setAppMode] = useState<'demo' | 'live'>(
    process.env.EXPO_PUBLIC_APP_MODE === 'live' ? 'live' : 'demo'
  );
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('guest');
  const [apartments, setApartments] = useState<ApartmentListing[]>(INITIAL_APARTMENTS);
  const [bookings, setBookings] = useState<BookingRecord[]>(INITIAL_BOOKINGS);
  const [payments, setPayments] = useState<PaymentTransaction[]>(INITIAL_PAYMENTS);
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [conversations, setConversations] = useState<ConversationThread[]>(INITIAL_CONVERSATIONS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [collections, setCollections] = useState<SavedCollection[]>(INITIAL_COLLECTIONS);
  const [savedIds, setSavedIds] = useState<string[]>(['apt_01', 'apt_03', 'apt_06']);
  const [zeroCommissionDemo, setZeroCommissionDemo] = useState<boolean>(false);

  const syncLiveData = async (roleOverride?: UserRole) => {
    const role = roleOverride || activeRole;
    try {
      const aptRes = await roamverlyApi.getApartments();
      const apiApartments = aptRes.data?.items || [];
      if (apiApartments.length > 0) {
        setApartments(
          apiApartments.map((a: Record<string, any>) => ({
            id: String(a._id),
            hostId: String(a.hostProfileId || 'host_01'),
            hostName: 'Verified Roamverly Host',
            hostInitials: 'RH',
            hostRating: 4.9,
            title: a.title,
            subtitle: a.subtitle || '',
            category: a.category,
            city: a.city,
            neighborhood: a.neighborhood,
            address: a.address,
            mapCoords: {
              xPercent: 40,
              yPercent: 50,
              lat: a.location?.lat || 12.9716,
              lng: a.location?.lng || 77.5946,
            },
            buildingName: a.buildingName || 'Roamverly Suites',
            unitCategoryLabel: a.unitCategoryLabel || 'Apartment',
            nightlyRatePaise: a.nightlyRatePaise,
            weekendRatePaise: a.weekendRatePaise,
            cleaningFeePaise: a.cleaningFeePaise || 0,
            securityDepositPaise: a.securityDepositPaise || 0,
            longStayDiscountPct: a.longStayDiscountPct || 0,
            minNights: a.minNights || 1,
            maxNights: a.maxNights || 30,
            advanceNoticeDays: a.advanceNoticeDays || 0,
            instantBook: Boolean(a.instantBook),
            maxGuests: a.maxGuests || 2,
            bedrooms: a.bedrooms || 1,
            bathrooms: a.bathrooms || 1,
            rooms: a.rooms || 2,
            rating: a.rating || 5.0,
            reviewCount: a.reviewCount || 0,
            cancellationPolicy: a.cancellationPolicy || 'Flexible',
            checkInTime: a.checkInTime || '14:00',
            checkOutTime: a.checkOutTime || '11:00',
            description: a.description || '',
            amenities: a.amenities || [],
            houseRules: a.houseRules || [],
            checkInGuide: a.checkInGuide || {
              accessCode: '1234#',
              wifiName: 'Roamverly_WiFi',
              wifiPassword: 'Welcome2026',
              arrivalNotes: 'Check-in details provided.',
            },
            galleryImages: a.galleryImages || [],
            featured: Boolean(a.featured),
            offerBadge: a.offerBadge,
            status: a.status || 'published',
            units: (a.units || []).map((u: Record<string, any>) => ({
              id: String(u._id),
              apartmentId: String(a._id),
              unitCode: u.unitCode,
              floor: u.floor || '1st Floor',
              status: u.status || 'active',
            })),
            calendarOverrides: {},
          }))
        );
      }

      if (role === 'admin') {
        const payRes = await roamverlyApi.getAdminPaymentsList();
        const items = payRes.data?.items || [];
        setPayments(
          items.map((p: Record<string, any>) => ({
            id: String(p._id),
            bookingId: String(p.bookingId),
            bookingReference: p.bookingReference,
            guestId: String(p.guestUserId?._id || p.guestUserId),
            guestName: p.guestUserId?.name || 'Guest',
            hostId: String(p.hostUserId?._id || p.hostUserId),
            hostName: p.hostUserId?.name || 'Host',
            method: p.method || 'UPI',
            status: p.status,
            grossAmountPaise: p.grossAmountPaise,
            commissionPaise: p.commissionPaise,
            gatewayFeePaise: p.gatewayFeePaise || 0,
            hostPayablePaise: p.hostPayablePaise,
            refundAmountPaise: p.refundAmountPaise || 0,
            refundStatus: p.refundStatus || 'none',
            settlementStatus: p.settlementStatus || 'held',
            releaseEligibilityLabel:
              p.settlementStatus === 'settled' ? 'Settled' : 'Held • Checkout + 8h',
            providerOrderId: p.providerOrderId,
            providerPaymentId: p.providerPaymentId || '',
            providerTransferId: p.providerTransferId,
            providerRefundId: p.providerRefundId,
            createdAt: p.createdAt,
            isDemo: Boolean(p.isDemo),
          }))
        );
      }
    } catch {
      // Keep local view state if offline/unreachable
    }
  };

  useEffect(() => {
    if (appMode !== 'live' || !currentUser) {
      disconnectRoamverlySocket();
      return;
    }

    let mounted = true;
    (async () => {
      const token = await getStoredAccessToken();
      if (!token || !mounted) return;
      const sock = connectRoamverlySocket(token);
      conversations.forEach((c) => joinConversationRoom(c.id));
      sock.on('chat:message', (incoming: Record<string, any>) => {
        const convId = String(incoming.conversationId || '');
        if (!convId) return;
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== convId) return c;
            if (c.messages.some((m) => m.id === String(incoming._id))) return c;
            return {
              ...c,
              lastMessageAt: incoming.createdAt || new Date().toISOString(),
              messages: [
                ...c.messages,
                {
                  id: String(incoming._id || Date.now()),
                  conversationId: convId,
                  senderRole: incoming.senderRole || 'host',
                  senderName: incoming.senderRole === 'host' ? c.hostName : c.guestName,
                  text: incoming.text || '',
                  attachmentLabel: incoming.attachmentUrl,
                  createdAt: incoming.createdAt || new Date().toISOString(),
                  read: true,
                },
              ],
            };
          })
        );
      });
    })();

    return () => {
      mounted = false;
    };
  }, [appMode, currentUser]);

  const requestOtpLive = async (email: string) => {
    const { data } = await roamverlyApi.requestEmailOtp(email);
    return { devOtpHint: data?.devOtpHint };
  };

  const verifyOtpLive = async (email: string, code: string, name?: string, city?: string) => {
    const { data } = await roamverlyApi.verifyEmailOtp({ email, code, name, city });
    await saveAuthTokens(data.accessToken, data.refreshToken);
    const u = data.user;
    const initials = String(u.name || 'RV')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s: string) => s[0].toUpperCase())
      .join('');
    setCurrentUser({
      id: String(u.id),
      name: u.name,
      email: u.email,
      phone: u.phone || '+91 98000 12345',
      city: u.city || 'Bengaluru',
      avatarColor: '#14213D',
      initials,
      roles: u.roles || ['guest'],
      isDemo: false,
      marketingOptIn: true,
      pushOptIn: true,
    });
    const nextRole: UserRole = u.roles?.includes('host') ? 'host' : 'guest';
    setActiveRole(nextRole);
    await syncLiveData(nextRole);
  };

  const loginAdminLive = async (email: string, password: string) => {
    const { data } = await roamverlyApi.adminLogin(email, password);
    await saveAuthTokens(data.accessToken, data.refreshToken);
    const u = data.user;
    setCurrentUser({
      id: String(u.id),
      name: u.name,
      email: u.email,
      phone: '',
      city: 'Bengaluru',
      avatarColor: '#182230',
      initials: 'FV',
      roles: ['admin'],
      isDemo: false,
      marketingOptIn: false,
      pushOptIn: false,
    });
    setActiveRole('admin');
    await syncLiveData('admin');
  };

  const loginAsDemoRole = (role: UserRole) => {
    const template = DEMO_ACCOUNTS[role];
    setCurrentUser({ ...template });
    setActiveRole(role);
  };

  const loginWithEmailOtp = (
    email: string,
    name?: string,
    city?: string,
    hostConfig?: { businessName: string; address: string; payoutBankLabel: string }
  ) => {
    const cleanName = name?.trim() || email.split('@')[0].replace(/[._]/g, ' ');
    const initials = cleanName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'RV';

    setCurrentUser({
      id: `usr_${Date.now()}`,
      name: cleanName,
      email: email.trim().toLowerCase(),
      phone: '+91 98000 12345',
      city: city?.trim() || 'Bengaluru',
      avatarColor: '#14213D',
      initials,
      roles: hostConfig ? ['guest', 'host'] : ['guest'],
      isDemo: true,
      marketingOptIn: true,
      pushOptIn: true,
      hostProfile: hostConfig
        ? {
            id: 'host_01',
            businessName: hostConfig.businessName.trim() || `${cleanName} Residences`,
            bio: 'Roamverly Host offering verified apartments with clear house rules and reliable check-in.',
            address: hostConfig.address.trim() || `${city?.trim() || 'Bengaluru'}, India`,
            verificationStatus: 'verified',
            payoutBankLabel:
              hostConfig.payoutBankLabel.trim() || 'ICICI Bank •••• 1044 (Demo Route)',
            routeAccountId: 'acc_route_demo_new',
            payoutReady: true,
            rating: 4.9,
            reviewCount: 0,
            responseRate: 100,
            joinedYear: 2026,
          }
        : undefined,
    });
    setActiveRole(hostConfig ? 'host' : 'guest');
  };

  const logout = () => {
    if (appMode === 'live') {
      void roamverlyApi.logoutSession().catch(() => undefined);
      void clearAuthTokens();
      disconnectRoamverlySocket();
    }
    setCurrentUser(null);
    setActiveRole('guest');
  };

  const resetDemoData = () => {
    setApartments(INITIAL_APARTMENTS);
    setBookings(INITIAL_BOOKINGS);
    setPayments(INITIAL_PAYMENTS);
    setReviews(INITIAL_REVIEWS);
    setConversations(INITIAL_CONVERSATIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCollections(INITIAL_COLLECTIONS);
    setSavedIds(['apt_01', 'apt_03', 'apt_06']);
    setZeroCommissionDemo(false);
  };

  const switchRole = (role: 'guest' | 'host') => {
    if (!currentUser) return;
    if (role === 'host' && !currentUser.roles.includes('host')) return;
    setActiveRole(role);
  };

  const becomeHost = (businessName: string, address: string, payoutBankLabel: string) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const hostId = prev.hostProfile?.id || 'host_01';
      return {
        ...prev,
        roles: Array.from(new Set([...prev.roles, 'host'])),
        hostProfile: {
          id: hostId,
          businessName: businessName.trim() || `${prev.name} Residences`,
          bio: 'Roamverly Host offering verified apartments with clear house rules and reliable check-in.',
          address: address.trim(),
          verificationStatus: 'verified',
          payoutBankLabel: payoutBankLabel.trim() || 'HDFC Bank •••• 4821 (Demo Route)',
          routeAccountId: 'acc_route_demo_new',
          payoutReady: true,
          rating: 4.9,
          reviewCount: 0,
          responseRate: 100,
          joinedYear: 2026,
        },
      };
    });
    setActiveRole('host');
  };

  const updateProfile = (
    patch: Partial<Pick<UserAccount, 'name' | 'phone' | 'city' | 'marketingOptIn' | 'pushOptIn'>>
  ) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...patch } : prev));
    if (appMode === 'live') {
      void roamverlyApi.updateMe(patch).catch(() => undefined);
    }
  };

  const toggleSaved = (apartmentId: string) => {
    setSavedIds((prev) => {
      const removing = prev.includes(apartmentId);
      if (removing) {
        setCollections((cols) =>
          cols.map((c) => ({
            ...c,
            apartmentIds: c.apartmentIds.filter((id) => id !== apartmentId),
          }))
        );
        return prev.filter((id) => id !== apartmentId);
      }
      return [...prev, apartmentId];
    });
    if (appMode === 'live') {
      void roamverlyApi.toggleWishlist(apartmentId).catch(() => undefined);
    }
  };

  const addToCollection = (collectionId: string, apartmentId: string) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? {
              ...c,
              apartmentIds: c.apartmentIds.includes(apartmentId)
                ? c.apartmentIds
                : [...c.apartmentIds, apartmentId],
            }
          : c
      )
    );
    setSavedIds((prev) => (prev.includes(apartmentId) ? prev : [...prev, apartmentId]));
  };

  const removeFromCollection = (collectionId: string, apartmentId: string) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, apartmentIds: c.apartmentIds.filter((id) => id !== apartmentId) }
          : c
      )
    );
  };

  const createCollection = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setCollections((prev) => [
      ...prev,
      { id: `col_${Date.now()}`, name: trimmed, apartmentIds: [] },
    ]);
  };

  const createBooking = (input: CreateBookingInput): BookingRecord => {
    const apt = apartments.find((a) => a.id === input.apartmentId) || apartments[0];
    const nights = calculateNights(input.checkInDate, input.checkOutDate);
    const nightlySubtotalPaise = apt.nightlyRatePaise * nights;
    const cleaningFeePaise = apt.cleaningFeePaise;
    const promo = input.promoCode?.trim().toUpperCase();
    const discountPaise =
      promo === 'ROAM500'
        ? 50000
        : nights >= 7
        ? Math.round((nightlySubtotalPaise * apt.longStayDiscountPct) / 100)
        : 0;
    const grossAmountPaise = Math.max(10000, nightlySubtotalPaise + cleaningFeePaise - discountPaise);
    const configuredCommission = zeroCommissionDemo ? 0 : BrandMeta.commissionFixedPaise;
    const commissionPaise = calculateCommissionPaise(grossAmountPaise, configuredCommission);
    const gatewayFeePaise = Math.round(grossAmountPaise * 0.02);
    const hostPayablePaise = Math.max(0, grossAmountPaise - commissionPaise);

    const chosenUnit =
      (input.unitId ? apt.units.find((u) => u.id === input.unitId) : undefined) ||
      apt.units.find((u) => u.status === 'active') ||
      apt.units[0];

    const newBooking: BookingRecord = {
      id: `bkg_${Date.now()}`,
      reference: `RV-2026-${Math.floor(2000 + Math.random() * 7999)}`,
      apartmentId: apt.id,
      apartmentTitle: apt.title,
      apartmentCity: apt.city,
      apartmentImage: apt.galleryImages[0],
      unitId: chosenUnit?.id,
      unitCode: chosenUnit?.unitCode,
      guestId: currentUser?.id || 'usr_guest_01',
      guestName: currentUser?.name || 'Demo Guest',
      guestEmail: currentUser?.email || 'guest.demo@roamverly.example',
      guestPhone: currentUser?.phone || '+91 98450 11223',
      hostId: apt.hostId,
      hostName: apt.hostName,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      nights,
      adults: input.adults,
      children: input.children,
      specialRequests: input.specialRequests,
      promoCode: promo || undefined,
      bookingMode: apt.instantBook ? 'instant' : 'request',
      status: apt.instantBook ? 'awaiting_payment' : 'awaiting_host_approval',
      paymentStatus: 'created',
      refundStatus: 'none',
      settlementStatus: 'held',
      grossAmountPaise,
      nightlySubtotalPaise,
      cleaningFeePaise,
      discountPaise,
      guestServiceFeePaise: 0,
      commissionPaise,
      gatewayFeePaise,
      hostPayablePaise,
      refundAmountPaise: 0,
      cancellationPolicySnapshot: apt.cancellationPolicy,
      holdReason: apt.instantBook
        ? '15-min inventory hold pending payment'
        : 'Inventory held awaiting host confirmation',
      createdAt: new Date().toISOString(),
      reviewed: false,
    };

    setBookings((prev) => [newBooking, ...prev]);

    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        recipientRole: 'host',
        category: 'booking',
        title: apt.instantBook
          ? `New Instant Booking Hold • ${newBooking.reference}`
          : `New Request to Book • ${newBooking.reference}`,
        body: `${newBooking.guestName} selected ${apt.title} (${nights} nights).`,
        createdAt: 'Just now',
        read: false,
        deepLink: `/(host)/booking/${newBooking.id}`,
      },
      ...prev,
    ]);

    return newBooking;
  };

  const simulateRazorpayPayment = (
    bookingId: string,
    method: 'UPI' | 'Card' | 'NetBanking',
    outcome: 'captured' | 'pending' | 'failed'
  ) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              paymentStatus: outcome,
              status: outcome === 'captured' ? 'confirmed' : b.status,
              holdReason:
                outcome === 'captured'
                  ? 'Held until Checkout + 8 hours'
                  : outcome === 'pending'
                  ? 'Awaiting gateway webhook confirmation'
                  : 'Payment failed — retry required',
            }
          : b
      )
    );

    const tx: PaymentTransaction = {
      id: `pay_${Date.now()}`,
      bookingId: target.id,
      bookingReference: target.reference,
      guestId: target.guestId,
      guestName: target.guestName,
      hostId: target.hostId,
      hostName: target.hostName,
      method,
      status: outcome,
      grossAmountPaise: target.grossAmountPaise,
      commissionPaise: target.commissionPaise,
      gatewayFeePaise: target.gatewayFeePaise,
      hostPayablePaise: target.hostPayablePaise,
      refundAmountPaise: 0,
      refundStatus: 'none',
      settlementStatus: 'held',
      releaseEligibilityLabel:
        outcome === 'captured'
          ? 'Held • Releases Checkout + 8h'
          : outcome === 'pending'
          ? 'Pending Provider Webhook'
          : 'Failed Attempt',
      providerOrderId: `order_demo_${target.reference}`,
      providerPaymentId: `pay_demo_${method}_${Math.floor(1000 + Math.random() * 8999)}`,
      createdAt: new Date().toISOString(),
      isDemo: true,
    };

    setPayments((prev) => [tx, ...prev]);

    if (outcome === 'captured') {
      const bookedDates = getEachStayDate(target.checkInDate, target.checkOutDate);
      if (bookedDates.length > 0) {
        setApartments((prev) =>
          prev.map((a) => {
            if (a.id !== target.apartmentId) return a;
            const nextOverrides = { ...a.calendarOverrides };
            for (const d of bookedDates) {
              nextOverrides[d] = { date: d, status: 'booked', note: target.reference };
            }
            return { ...a, calendarOverrides: nextOverrides };
          })
        );
      }
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          recipientRole: 'guest',
          category: 'payment',
          title: `Booking Confirmed • ${target.reference}`,
          body: `Razorpay Demo ${method} payment verified. Check-in guide unlocked.`,
          createdAt: 'Just now',
          read: false,
          deepLink: `/(guest)/booking/${target.id}`,
        },
        ...prev,
      ]);
    }
  };

  const requestGuestBookingChange = (
    bookingId: string,
    newCheckIn: string,
    newCheckOut: string,
    adults: number
  ) => {
    const target = bookings.find((b) => b.id === bookingId);
    const apt = apartments.find((a) => a.id === target?.apartmentId);
    const nights = calculateNights(newCheckIn, newCheckOut);
    if (!target || !apt) return;

    const nightlySubtotalPaise = apt.nightlyRatePaise * nights;
    const discountPaise =
      target.promoCode === 'ROAM500'
        ? 50000
        : nights >= 7
        ? Math.round((nightlySubtotalPaise * apt.longStayDiscountPct) / 100)
        : 0;
    const grossAmountPaise = Math.max(
      10000,
      nightlySubtotalPaise + target.cleaningFeePaise - discountPaise
    );
    const commissionPaise = calculateCommissionPaise(grossAmountPaise, target.commissionPaise);
    const gatewayFeePaise = Math.round(grossAmountPaise * 0.02);
    const hostPayablePaise = Math.max(0, grossAmountPaise - commissionPaise);

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              checkInDate: newCheckIn,
              checkOutDate: newCheckOut,
              nights,
              adults,
              nightlySubtotalPaise,
              discountPaise,
              grossAmountPaise,
              commissionPaise,
              gatewayFeePaise,
              hostPayablePaise,
            }
          : b
      )
    );

    if (target.paymentStatus === 'captured') {
      setPayments((prev) =>
        prev.map((p) =>
          p.bookingId === bookingId && p.status === 'captured'
            ? {
                ...p,
                grossAmountPaise,
                commissionPaise,
                gatewayFeePaise,
                hostPayablePaise,
              }
            : p
        )
      );
      const oldDates = getEachStayDate(target.checkInDate, target.checkOutDate);
      const newDates = getEachStayDate(newCheckIn, newCheckOut);
      setApartments((prev) =>
        prev.map((a) => {
          if (a.id !== target.apartmentId) return a;
          const nextOverrides = { ...a.calendarOverrides };
          for (const d of oldDates) {
            if (nextOverrides[d]?.status === 'booked' && nextOverrides[d]?.note === target.reference) {
              delete nextOverrides[d];
            }
          }
          for (const d of newDates) {
            nextOverrides[d] = { date: d, status: 'booked', note: target.reference };
          }
          return { ...a, calendarOverrides: nextOverrides };
        })
      );
    }

    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        recipientRole: 'host',
        category: 'booking',
        title: `Dates Updated • ${target.reference}`,
        body: `${target.guestName} updated stay to ${newCheckIn} → ${newCheckOut} (${nights} nights).`,
        createdAt: 'Just now',
        read: false,
        deepLink: `/(host)/booking/${target.id}`,
      },
      ...prev,
    ]);
  };

  const getCancelRefundPreviewPaise = (bookingId: string): number => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target || target.paymentStatus !== 'captured') return 0;
    if (target.cancellationPolicySnapshot === 'Flexible') return target.grossAmountPaise;
    if (target.cancellationPolicySnapshot === 'Moderate') {
      return Math.round(target.grossAmountPaise * 0.5);
    }
    return 0;
  };

  const cancelGuestBooking = (bookingId: string) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;
    const isPaid = target.paymentStatus === 'captured';
    const refundPaise = getCancelRefundPreviewPaise(bookingId);
    const nextCommissionPaise = !isPaid
      ? 0
      : refundPaise >= target.grossAmountPaise
      ? 0
      : Math.min(target.commissionPaise, Math.max(0, target.grossAmountPaise - refundPaise));
    const nextHostPayablePaise = isPaid
      ? Math.max(0, target.grossAmountPaise - refundPaise - nextCommissionPaise)
      : 0;

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'cancelled_by_guest',
              paymentStatus:
                refundPaise === b.grossAmountPaise && isPaid
                  ? 'refunded'
                  : refundPaise > 0
                  ? 'partially_refunded'
                  : b.paymentStatus,
              refundStatus: refundPaise > 0 ? 'processed' : 'none',
              refundAmountPaise: refundPaise,
              commissionPaise: nextCommissionPaise,
              hostPayablePaise: nextHostPayablePaise,
              holdReason: refundPaise > 0 ? 'Refund processed automatically (Demo)' : 'Cancelled',
            }
          : b
      )
    );

    if (refundPaise > 0) {
      setPayments((prev) =>
        prev.map((p) =>
          p.bookingId === bookingId && p.status === 'captured'
            ? {
                ...p,
                status: refundPaise === p.grossAmountPaise ? 'refunded' : 'partially_refunded',
                refundAmountPaise: refundPaise,
                refundStatus: 'processed',
                commissionPaise: nextCommissionPaise,
                hostPayablePaise: nextHostPayablePaise,
                providerRefundId: `rfnd_demo_${Math.floor(1000 + Math.random() * 8999)}`,
                releaseEligibilityLabel:
                  refundPaise === p.grossAmountPaise
                    ? `Full Refund Processed (${target.cancellationPolicySnapshot} Policy)`
                    : `Partial Refund Processed (${target.cancellationPolicySnapshot} Policy)`,
              }
            : p
        )
      );
    }

    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        recipientRole: 'host',
        category: 'booking',
        title: `Booking Cancelled • ${target.reference}`,
        body: `${target.guestName} cancelled ${target.apartmentTitle}. Dates released to calendar.`,
        createdAt: 'Just now',
        read: false,
        deepLink: `/(host)/booking/${target.id}`,
      },
      ...prev,
    ]);

    const releaseDates = getEachStayDate(target.checkInDate, target.checkOutDate);
    if (releaseDates.length > 0) {
      setApartments((prev) =>
        prev.map((a) => {
          if (a.id !== target.apartmentId) return a;
          const nextOverrides = { ...a.calendarOverrides };
          for (const d of releaseDates) {
            if (nextOverrides[d]?.status === 'booked' && nextOverrides[d]?.note === target.reference) {
              delete nextOverrides[d];
            }
          }
          return { ...a, calendarOverrides: nextOverrides };
        })
      );
    }
  };

  const submitGuestReview = (bookingId: string, rating: number, comment: string) => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;
    const newRev: ReviewItem = {
      id: `rev_${Date.now()}`,
      apartmentId: target.apartmentId,
      bookingId: target.id,
      guestName: target.guestName,
      guestInitials: target.guestName
        .split(' ')
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      rating,
      comment: comment.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setReviews((prev) => [newRev, ...prev]);
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, reviewed: true } : b)));
    setApartments((prev) =>
      prev.map((a) => {
        if (a.id !== target.apartmentId) return a;
        const nextCount = a.reviewCount + 1;
        const nextRating = Number(((a.rating * a.reviewCount + rating) / nextCount).toFixed(2));
        return { ...a, reviewCount: nextCount, rating: nextRating };
      })
    );
  };

  const toggleListingStatus = (apartmentId: string): { ok: boolean; reason?: string } => {
    const apt = apartments.find((a) => a.id === apartmentId);
    if (!apt) return { ok: false, reason: 'Listing not found.' };
    if (apt.status !== 'published') {
      if (apt.galleryImages.length === 0 || apt.units.length === 0) {
        return { ok: false, reason: 'At least 1 photo and 1 unit required before publishing.' };
      }
      if (!currentUser?.hostProfile?.payoutReady) {
        return { ok: false, reason: 'Verified Razorpay Route bank account required before publishing.' };
      }
    }
    setApartments((prev) =>
      prev.map((a) =>
        a.id === apartmentId
          ? { ...a, status: a.status === 'published' ? 'paused' : 'published' }
          : a
      )
    );
    return { ok: true };
  };

  const saveListing = (listing: Partial<ApartmentListing> & { id?: string }): ApartmentListing => {
    if (listing.id) {
      let updated: ApartmentListing | undefined;
      setApartments((prev) =>
        prev.map((a) => {
          if (a.id !== listing.id) return a;
          updated = { ...a, ...listing };
          return updated;
        })
      );
      return updated || apartments[0];
    }

    const newApt: ApartmentListing = {
      id: `apt_${Date.now()}`,
      hostId: currentUser?.hostProfile?.id || 'host_01',
      hostName: currentUser?.name || 'Meera Nair',
      hostInitials: currentUser?.initials || 'MN',
      hostRating: currentUser?.hostProfile?.rating || 4.9,
      title: listing.title || 'New Roamverly Residence',
      subtitle: listing.subtitle || 'Modern serviced apartment ready for travelers',
      category: listing.category || 'Serviced Loft',
      city: listing.city || 'Bengaluru',
      neighborhood: listing.neighborhood || 'Koramangala',
      address: listing.address || 'Koramangala 4th Block, Bengaluru',
      mapCoords: { xPercent: 45, yPercent: 60, lat: 12.9352, lng: 77.6245 },
      buildingName: listing.buildingName || 'Roamverly Suites',
      unitCategoryLabel: listing.unitCategoryLabel || '1BHK Apartment',
      nightlyRatePaise: listing.nightlyRatePaise || 420000,
      weekendRatePaise: listing.weekendRatePaise || 480000,
      cleaningFeePaise: listing.cleaningFeePaise || 40000,
      securityDepositPaise: listing.securityDepositPaise || 0,
      longStayDiscountPct: 10,
      minNights: 1,
      maxNights: 30,
      advanceNoticeDays: 0,
      instantBook: listing.instantBook ?? true,
      maxGuests: listing.maxGuests || 2,
      bedrooms: listing.bedrooms || 1,
      bathrooms: listing.bathrooms || 1,
      rooms: listing.rooms || 2,
      rating: 5.0,
      reviewCount: 0,
      cancellationPolicy: listing.cancellationPolicy || 'Flexible',
      checkInTime: listing.checkInTime || '14:00',
      checkOutTime: listing.checkOutTime || '11:00',
      description: listing.description || 'Thoughtfully furnished serviced apartment.',
      amenities: listing.amenities || ['Fiber Wi-Fi', 'Air Conditioning', 'Full Kitchen'],
      houseRules: listing.houseRules || ['No smoking indoors', 'Quiet hours after 22:00'],
      checkInGuide: {
        accessCode: '1209#',
        wifiName: 'Roamverly_Guest',
        wifiPassword: 'StayWelcome26',
        arrivalNotes: 'Self check-in keypad instructions sent upon booking.',
      },
      galleryImages: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
      ],
      featured: false,
      status: 'published',
      units: [
        {
          id: `unit_${Date.now()}`,
          apartmentId: '',
          unitCode: `${listing.buildingName || 'Suite'} • 101`,
          floor: '1st Floor',
          status: 'active',
        },
      ],
      calendarOverrides: {},
    };
    newApt.units[0].apartmentId = newApt.id;
    setApartments((prev) => [newApt, ...prev]);
    return newApt;
  };

  const toggleUnitStatus = (apartmentId: string, unitId: string) => {
    setApartments((prev) =>
      prev.map((a) => {
        if (a.id !== apartmentId) return a;
        return {
          ...a,
          units: a.units.map((u) =>
            u.id === unitId
              ? { ...u, status: u.status === 'active' ? 'maintenance' : 'active' }
              : u
          ),
        };
      })
    );
  };

  const addUnitToApartment = (apartmentId: string, unitCode: string, floor: string) => {
    const trimmedCode = unitCode.trim();
    if (!trimmedCode) return;
    setApartments((prev) =>
      prev.map((a) => {
        if (a.id !== apartmentId) return a;
        return {
          ...a,
          units: [
            ...a.units,
            {
              id: `unit_${Date.now()}`,
              apartmentId: a.id,
              unitCode: trimmedCode,
              floor: floor.trim() || '1st Floor',
              status: 'active',
            },
          ],
        };
      })
    );
  };

  const toggleCalendarDayBlock = (apartmentId: string, date: string) => {
    setApartments((prev) =>
      prev.map((a) => {
        if (a.id !== apartmentId) return a;
        const current = a.calendarOverrides[date];
        if (current?.status === 'booked') return a;
        const nextOverrides = { ...a.calendarOverrides };
        if (current?.status === 'blocked') {
          delete nextOverrides[date];
        } else {
          nextOverrides[date] = { date, status: 'blocked', note: 'Host block' };
        }
        return { ...a, calendarOverrides: nextOverrides };
      })
    );
  };

  const updateApartmentRates = (
    apartmentId: string,
    nightlyPaise: number,
    weekendPaise: number,
    cleaningPaise: number,
    minNights: number
  ) => {
    setApartments((prev) =>
      prev.map((a) =>
        a.id === apartmentId
          ? {
              ...a,
              nightlyRatePaise: nightlyPaise,
              weekendRatePaise: weekendPaise,
              cleaningFeePaise: cleaningPaise,
              minNights,
            }
          : a
      )
    );
  };

  const respondToBookingRequest = (bookingId: string, decision: 'accept' | 'decline') => {
    const target = bookings.find((b) => b.id === bookingId);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: decision === 'accept' ? 'awaiting_payment' : 'declined',
              holdReason:
                decision === 'accept'
                  ? 'Approved by Host — guest payment window open'
                  : 'Declined by Host — inventory released',
            }
          : b
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          recipientRole: 'guest',
          category: 'booking',
          title:
            decision === 'accept'
              ? `Request Approved • ${target.reference}`
              : `Request Declined • ${target.reference}`,
          body:
            decision === 'accept'
              ? `${target.hostName} approved ${target.apartmentTitle}. Tap to complete payment.`
              : `${target.hostName} could not accommodate ${target.apartmentTitle} for those dates.`,
          createdAt: 'Just now',
          read: false,
          deepLink: `/(guest)/booking/${target.id}`,
        },
        ...prev,
      ]);
    }
  };

  const assignUnitToBooking = (bookingId: string, unitId: string) => {
    const target = bookings.find((b) => b.id === bookingId);
    const apt = apartments.find((a) => a.id === target?.apartmentId);
    const unit = apt?.units.find((u) => u.id === unitId);
    if (!unit) return;
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, unitId: unit.id, unitCode: unit.unitCode } : b))
    );
  };

  const verifyCheckIn = (bookingId: string) => {
    const nowIso = new Date().toISOString();
    const target = bookings.find((b) => b.id === bookingId);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'checked_in',
              checkInVerifiedAt: nowIso,
              holdReason: 'Active stay — payout held until Checkout + 8h',
            }
          : b
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          recipientRole: 'guest',
          category: 'booking',
          title: `Check-In Verified • ${target.reference}`,
          body: `Welcome to ${target.apartmentTitle}! Enjoy your stay.`,
          createdAt: 'Just now',
          read: false,
          deepLink: `/(guest)/booking/${target.id}`,
        },
        ...prev,
      ]);
    }
  };

  const verifyCheckOut = (bookingId: string) => {
    const now = new Date();
    const eligibleAt = new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString();
    const target = bookings.find((b) => b.id === bookingId);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'checked_out',
              checkOutVerifiedAt: now.toISOString(),
              settlementEligibleAt: eligibleAt,
              settlementStatus: 'held',
              holdReason: 'Checkout verified • Payout eligible in 8 hours',
            }
          : b
      )
    );
    setPayments((prev) =>
      prev.map((p) =>
        p.bookingId === bookingId
          ? {
              ...p,
              releaseEligibilityLabel: 'Checkout Verified • Releases +8h',
            }
          : p
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          recipientRole: 'guest',
          category: 'booking',
          title: `Check-Out Verified • ${target.reference}`,
          body: `Thanks for staying at ${target.apartmentTitle}! Tap to leave a review.`,
          createdAt: 'Just now',
          read: false,
          deepLink: `/(guest)/booking/${target.id}`,
        },
        ...prev,
      ]);
    }
  };

  const markNoShow = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'no_show',
              holdReason: 'Marked No-Show — external ops review in Option 1',
            }
          : b
      )
    );
  };

  const createOfflineWalkInBooking = (input: {
    apartmentId: string;
    guestName: string;
    guestPhone: string;
    checkInDate: string;
    checkOutDate: string;
    grossAmountPaise: number;
  }): BookingRecord => {
    const apt = apartments.find((a) => a.id === input.apartmentId) || apartments[0];
    const nights = calculateNights(input.checkInDate, input.checkOutDate);
    const newBkg: BookingRecord = {
      id: `bkg_${Date.now()}`,
      reference: `RV-OFF-${Math.floor(1000 + Math.random() * 8999)}`,
      apartmentId: apt.id,
      apartmentTitle: apt.title,
      apartmentCity: apt.city,
      apartmentImage: apt.galleryImages[0],
      unitId: apt.units[0]?.id,
      unitCode: apt.units[0]?.unitCode,
      guestId: 'offline_walkin',
      guestName: input.guestName,
      guestEmail: 'walkin@roamverly.example',
      guestPhone: input.guestPhone,
      hostId: apt.hostId,
      hostName: apt.hostName,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      nights,
      adults: 1,
      children: 0,
      bookingMode: 'instant',
      isOfflineWalkIn: true,
      status: 'confirmed',
      paymentStatus: 'captured',
      refundStatus: 'none',
      settlementStatus: 'settled',
      grossAmountPaise: input.grossAmountPaise,
      nightlySubtotalPaise: input.grossAmountPaise,
      cleaningFeePaise: 0,
      discountPaise: 0,
      guestServiceFeePaise: 0,
      commissionPaise: 0,
      gatewayFeePaise: 0,
      hostPayablePaise: input.grossAmountPaise,
      refundAmountPaise: 0,
      cancellationPolicySnapshot: apt.cancellationPolicy,
      holdReason: 'Permitted offline walk-in reservation',
      createdAt: new Date().toISOString(),
      reviewed: false,
    };
    setBookings((prev) => [newBkg, ...prev]);
    setPayments((prev) => [
      {
        id: `pay_${Date.now()}`,
        bookingId: newBkg.id,
        bookingReference: newBkg.reference,
        guestId: newBkg.guestId,
        guestName: newBkg.guestName,
        hostId: newBkg.hostId,
        hostName: newBkg.hostName,
        method: 'UPI',
        status: 'captured',
        grossAmountPaise: newBkg.grossAmountPaise,
        commissionPaise: 0,
        gatewayFeePaise: 0,
        hostPayablePaise: newBkg.hostPayablePaise,
        refundAmountPaise: 0,
        refundStatus: 'none',
        settlementStatus: 'settled',
        releaseEligibilityLabel: 'Offline Walk-In (Direct Settlement)',
        providerOrderId: `walkin_${newBkg.reference}`,
        providerPaymentId: `walkin_cash_upi_${Math.floor(1000 + Math.random() * 8999)}`,
        createdAt: new Date().toISOString(),
        isDemo: true,
      },
      ...prev,
    ]);
    const walkDates = getEachStayDate(input.checkInDate, input.checkOutDate);
    if (walkDates.length > 0) {
      setApartments((prev) =>
        prev.map((a) => {
          if (a.id !== apt.id) return a;
          const nextOverrides = { ...a.calendarOverrides };
          for (const d of walkDates) {
            nextOverrides[d] = { date: d, status: 'booked', note: newBkg.reference };
          }
          return { ...a, calendarOverrides: nextOverrides };
        })
      );
    }
    return newBkg;
  };

  const advanceDemoSettlementClock8h = (bookingId: string) => {
    const settledIso = new Date().toISOString();
    const trfId = `trf_demo_${Math.floor(1000 + Math.random() * 8999)}`;
    const target = bookings.find((b) => b.id === bookingId);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'completed',
              settlementStatus: 'settled',
              settledAt: settledIso,
              holdReason: `Demo +8h elapsed -> Settled via Route Mock (${trfId})`,
            }
          : b
      )
    );
    setPayments((prev) =>
      prev.map((p) =>
        p.bookingId === bookingId
          ? {
              ...p,
              settlementStatus: 'settled',
              providerTransferId: trfId,
              releaseEligibilityLabel: 'Demo +8h Settled via Route Mock',
            }
          : p
      )
    );
    if (target) {
      setNotifications((prev) => [
        {
          id: `notif_${Date.now()}`,
          recipientRole: 'host',
          category: 'payout',
          title: `Payout Settled • ${target.reference}`,
          body: `${formatInrFromPaise(target.hostPayablePaise)} transferred via Route Mock (${trfId}).`,
          createdAt: 'Just now',
          read: false,
          deepLink: `/(host)/earnings`,
        },
        ...prev,
      ]);
    }
  };

  const replyToReview = (reviewId: string, reply: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, hostReply: reply.trim() } : r))
    );
  };

  const reportReview = (reviewId: string) => {
    setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, reported: true } : r)));
  };

  const sendMessage = (
    conversationId: string,
    text: string,
    attachmentLabel?: string,
    explicitRole?: 'guest' | 'host'
  ) => {
    const trimmed = text.trim();
    if (!trimmed && !attachmentLabel) return;
    const senderRole: 'guest' | 'host' = explicitRole || (activeRole === 'host' ? 'host' : 'guest');
    const senderName = currentUser?.name || (senderRole === 'host' ? 'Meera Nair' : 'Aarav Kulkarni');
    const nowIso = new Date().toISOString();

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          lastMessageAt: nowIso,
          unreadForGuest: senderRole === 'host' ? c.unreadForGuest + 1 : 0,
          unreadForHost: senderRole === 'guest' ? c.unreadForHost + 1 : 0,
          messages: [
            ...c.messages,
            {
              id: `msg_${Date.now()}`,
              conversationId,
              senderRole,
              senderName,
              text: trimmed || 'Shared an attachment',
              attachmentLabel,
              createdAt: nowIso,
              read: true,
            },
          ],
        };
      })
    );
    if (appMode === 'live') {
      void roamverlyApi.sendMessage(conversationId, trimmed, attachmentLabel).catch(() => undefined);
    } else if (senderRole === 'guest') {
      setTimeout(() => {
        const replyIso = new Date().toISOString();
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== conversationId) return c;
            return {
              ...c,
              lastMessageAt: replyIso,
              unreadForHost: 0,
              messages: [
                ...c.messages,
                {
                  id: `msg_reply_${Date.now()}`,
                  conversationId,
                  senderRole: 'host',
                  senderName: c.hostName,
                  text: `Thanks for your message about ${c.apartmentTitle}! Everything is ready for your stay — let me know if you need anything else.`,
                  createdAt: replyIso,
                  read: true,
                },
              ],
            };
          })
        );
      }, 900);
    }
  };

  const startConversationWithHost = (apartmentId: string): string => {
    const myGuestId = currentUser?.id || 'usr_guest_01';
    const existing = conversations.find(
      (c) => c.apartmentId === apartmentId && c.guestId === myGuestId
    );
    if (existing) return existing.id;
    const apt = apartments.find((a) => a.id === apartmentId) || apartments[0];
    const newId = `conv_${Date.now()}`;
    const newConv: ConversationThread = {
      id: newId,
      apartmentId: apt.id,
      apartmentTitle: apt.title,
      guestId: myGuestId,
      guestName: currentUser?.name || 'Aarav Kulkarni',
      hostId: apt.hostId,
      hostName: apt.hostName,
      unreadForGuest: 0,
      unreadForHost: 0,
      lastMessageAt: new Date().toISOString(),
      messages: [
        {
          id: `msg_${Date.now()}`,
          conversationId: newId,
          senderRole: 'host',
          senderName: apt.hostName,
          text: `Welcome to ${apt.title}! Feel free to ask about dates, Wi-Fi speeds, or check-in timings.`,
          createdAt: new Date().toISOString(),
          read: true,
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    return newId;
  };

  const startConversationForBooking = (bookingId: string): string => {
    const bkg = bookings.find((b) => b.id === bookingId);
    if (!bkg) return conversations[0]?.id || 'conv_01';
    const existing = conversations.find(
      (c) =>
        (c.bookingReference && c.bookingReference === bkg.reference) ||
        (c.apartmentId === bkg.apartmentId && c.guestId === bkg.guestId)
    );
    if (existing) return existing.id;
    const newId = `conv_${Date.now()}`;
    const newConv: ConversationThread = {
      id: newId,
      bookingReference: bkg.reference,
      apartmentId: bkg.apartmentId,
      apartmentTitle: bkg.apartmentTitle,
      guestId: bkg.guestId,
      guestName: bkg.guestName,
      hostId: bkg.hostId,
      hostName: bkg.hostName,
      unreadForGuest: 0,
      unreadForHost: 0,
      lastMessageAt: new Date().toISOString(),
      messages: [
        {
          id: `msg_${Date.now()}`,
          conversationId: newId,
          senderRole: 'host',
          senderName: bkg.hostName,
          text: `Hi ${bkg.guestName}, reaching out regarding your stay (${bkg.reference}) at ${bkg.apartmentTitle}.`,
          createdAt: new Date().toISOString(),
          read: true,
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    return newId;
  };

  const markConversationRead = (conversationId: string, explicitRole?: 'guest' | 'host') => {
    const role = explicitRole || (activeRole === 'host' ? 'host' : 'guest');
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              unreadForGuest: role === 'guest' ? 0 : c.unreadForGuest,
              unreadForHost: role === 'host' ? 0 : c.unreadForHost,
            }
          : c
      )
    );
  };

  const markNotificationRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    );
    if (appMode === 'live') {
      void roamverlyApi.markNotificationRead(notificationId).catch(() => undefined);
    }
  };

  const markAllNotificationsRead = (role: 'guest' | 'host') => {
    setNotifications((prev) =>
      prev.map((n) => (n.recipientRole === role ? { ...n, read: true } : n))
    );
  };

  const value = useMemo<AppStateContextValue>(
    () => ({
      appMode,
      setAppMode,
      syncLiveData,
      requestOtpLive,
      verifyOtpLive,
      loginAdminLive,
      currentUser,
      activeRole,
      apartments,
      bookings,
      payments,
      reviews,
      conversations,
      notifications,
      collections,
      savedIds,
      zeroCommissionDemo,
      setZeroCommissionDemo,
      loginAsDemoRole,
      loginWithEmailOtp,
      logout,
      resetDemoData,
      switchRole,
      becomeHost,
      updateProfile,
      toggleSaved,
      addToCollection,
      removeFromCollection,
      createCollection,
      createBooking,
      simulateRazorpayPayment,
      requestGuestBookingChange,
      getCancelRefundPreviewPaise,
      cancelGuestBooking,
      submitGuestReview,
      toggleListingStatus,
      saveListing,
      toggleUnitStatus,
      addUnitToApartment,
      toggleCalendarDayBlock,
      updateApartmentRates,
      respondToBookingRequest,
      assignUnitToBooking,
      verifyCheckIn,
      verifyCheckOut,
      markNoShow,
      createOfflineWalkInBooking,
      advanceDemoSettlementClock8h,
      replyToReview,
      reportReview,
      sendMessage,
      startConversationWithHost,
      startConversationForBooking,
      markConversationRead,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      appMode,
      currentUser,
      activeRole,
      apartments,
      bookings,
      payments,
      reviews,
      conversations,
      notifications,
      collections,
      savedIds,
      zeroCommissionDemo,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

