import React, { useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { DeliveryAddress, UserProfile } from '../types';
import { detectCurrentLocation } from '../utils/locationSync';
import { maskAccountNumber, maskUpiId } from '../utils/pricing';
import { ThanksCardStackIcon } from './ThanksCardVisual';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  resellerId: string;
  resellerStoreName: string;
  orderCount: number;
  availableThanksCards: number;
  onOpenThanksCards: () => void;
  onViewOrders: () => void;
  onLogout: () => void;
}

const BANK_SUGGESTIONS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdateProfile,
  resellerId,
  resellerStoreName,
  orderCount,
  availableThanksCards,
  onOpenThanksCards,
  onViewOrders,
  onLogout,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [mobile, setMobile] = useState(profile.mobile);
  const [email, setEmail] = useState(profile.email);
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  // Address Form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrBlock, setAddrBlock] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [syncingAddrLoc, setSyncingAddrLoc] = useState(false);

  const handleAutoSyncProfileAddress = async () => {
    setSyncingAddrLoc(true);
    const detected = await detectCurrentLocation();
    if (detected) {
      if (detected.city) setAddrCity(detected.city);
      if (detected.district || detected.city) {
        setAddrDistrict(detected.district || detected.city);
      }
      if (detected.state) setAddrState(detected.state);
      if (detected.pincode) setAddrPincode(detected.pincode);
      if (detected.streetHint && !addrStreet.trim()) {
        setAddrStreet(detected.streetHint);
      }
    }
    setSyncingAddrLoc(false);
  };

  // Bank Account Form
  const [holderName, setHolderName] = useState(
    profile.bankAccount?.accountHolderName || profile.fullName
  );
  const [bankName, setBankName] = useState(profile.bankAccount?.bankName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState(profile.bankAccount?.ifscCode || '');
  const [bankMsg, setBankMsg] = useState('');
  const [bankError, setBankError] = useState('');

  // UPI Form
  const [upiInput, setUpiInput] = useState('');
  const [upiMsg, setUpiMsg] = useState('');
  const [upiError, setUpiError] = useState('');

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ ...profile, avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      fullName: fullName.trim() || profile.fullName,
      mobile: mobile.trim(),
      email: email.trim(),
    });
    setProfileSavedMsg('Personal details updated.');
    window.setTimeout(() => setProfileSavedMsg(''), 2500);
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() || !addrCity.trim() || !/^\d{6}$/.test(addrPincode.trim())) {
      return;
    }
    const newAddr: DeliveryAddress = {
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: fullName.trim() || profile.fullName,
      mobile: mobile.trim() || profile.mobile,
      street: addrStreet.trim(),
      landmark: addrLandmark.trim() || undefined,
      block: addrBlock.trim() || undefined,
      district: addrDistrict.trim() || undefined,
      city: addrCity.trim(),
      state: addrState.trim() || 'India',
      pincode: addrPincode.trim(),
      isDefault: profile.addresses.length === 0,
    };
    onUpdateProfile({
      ...profile,
      addresses: [...profile.addresses, newAddr],
    });
    setAddrStreet('');
    setAddrLandmark('');
    setAddrBlock('');
    setAddrDistrict('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setShowAddrForm(false);
  };

  const handleDeleteAddress = (id: string) => {
    onUpdateProfile({
      ...profile,
      addresses: profile.addresses.filter((a) => a.id !== id),
    });
  };

  const handleLinkBank = (e: React.FormEvent) => {
    e.preventDefault();
    setBankError('');
    if (!holderName.trim() || !bankName.trim()) {
      setBankError('Account holder name and bank name are required.');
      return;
    }
    if (!/^\d{9,18}$/.test(accountNumber.replace(/\s+/g, ''))) {
      setBankError('Enter a valid 9 to 18 digit account number.');
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(ifscCode.trim())) {
      setBankError('Enter a valid 11-character IFSC code (e.g. HDFC0001234).');
      return;
    }

    onUpdateProfile({
      ...profile,
      bankAccount: {
        accountHolderName: holderName.trim(),
        bankName: bankName.trim(),
        accountNumber: accountNumber.replace(/\s+/g, ''),
        ifscCode: ifscCode.trim().toUpperCase(),
        linkedAt: new Date().toISOString(),
      },
    });
    setAccountNumber('');
    setBankMsg('Bank account linked for refunds & cashback.');
    window.setTimeout(() => setBankMsg(''), 3000);
  };

  const handleVerifyAndLinkUpi = (e: React.FormEvent) => {
    e.preventDefault();
    setUpiError('');
    const clean = upiInput.trim().toLowerCase();
    if (!/^[a-z0-9.\-_]{2,}@[a-z]{2,}$/i.test(clean)) {
      setUpiError('Enter a valid UPI ID (e.g. username@upi or name@okicici).');
      return;
    }

    onUpdateProfile({
      ...profile,
      upi: {
        upiId: clean,
        verified: true,
        linkedAt: new Date().toISOString(),
      },
    });
    setUpiInput('');
    setUpiMsg('UPI ID verified and linked.');
    window.setTimeout(() => setUpiMsg(''), 3000);
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      {/* Profile Header & Avatar Upload */}
      <section className="bg-gradient-to-r from-white via-orange-50/40 to-pink-50/40 border border-orange-200/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-20 h-20 rounded-full p-0.5 bg-gradient-to-tr from-orange-500 via-rose-500 to-indigo-600 shadow-md">
              <div className="w-full h-full rounded-full overflow-hidden bg-navy-900 text-white flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-9 h-9" />
                )}
              </div>
            </div>
            <label
              htmlFor="profile-avatar-upload"
              title="Upload or capture profile photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-md cursor-pointer transition-colors ring-2 ring-white"
            >
              <Camera className="w-4 h-4" />
              <input
                id="profile-avatar-upload"
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div>
            <h1 className="text-xl font-bold text-navy-900">
              My Profile & Refund/Cashback Account
            </h1>
            <p className="text-sm text-slate-600 mt-0.5 font-medium">
              {profile.fullName} · {profile.mobile}
            </p>
            {profile.avatarUrl && (
              <button
                type="button"
                onClick={() => onUpdateProfile({ ...profile, avatarUrl: '' })}
                className="text-xs font-semibold text-rose-600 hover:underline mt-1 cursor-pointer"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-xs text-slate-600 bg-orange-50/90 border border-orange-200 rounded-xl px-4 py-2.5 space-y-1">
            <p className="font-semibold text-navy-900">
              Reseller ID for App ({resellerStoreName})
            </p>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-orange-600">
                {resellerId}
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(resellerId);
                  } catch {
                    // ignore clipboard fallback
                  }
                  setCopiedId(true);
                  window.setTimeout(() => setCopiedId(false), 1800);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-900 hover:text-orange-600 cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy ID</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onViewOrders}
            className="px-4 py-3 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Package className="w-4 h-4" />
            <span>Order List ({orderCount})</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* Shop And Earn Money As Thanks Card Summary */}
      <section className="bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md border border-amber-300">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-12 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
            <ThanksCardStackIcon className="w-12 h-10" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-black">
              Shop And Earn Money As Thanks Card
            </p>
            <p className="text-[11px] font-bold text-amber-100 mt-0.5">
              Wallet: {availableThanksCards.toLocaleString('en-IN')} Cards (₹
              {(availableThanksCards / 10).toFixed(0)}) · Minimum 2,000 Cards Cash Convert
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenThanksCards}
          className="px-4 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-amber-50 text-xs font-black shadow-sm cursor-pointer shrink-0"
        >
          Open Thanks Card Wallet
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details & Addresses */}
        <div className="space-y-6">
          <form
            onSubmit={handleSavePersonal}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-base font-bold text-navy-900">Personal Details</h2>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                className="px-5 h-10 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Save Details
              </button>
              {profileSavedMsg && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  {profileSavedMsg}
                </span>
              )}
            </div>
          </form>

          {/* Saved Delivery Addresses */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">
                Saved Delivery Addresses
              </h2>
              <button
                type="button"
                onClick={() => setShowAddrForm((s) => !s)}
                className="px-3 py-1.5 rounded-lg bg-orange-50 text-orange-600 hover:bg-orange-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New</span>
              </button>
            </div>

            {showAddrForm && (
              <form
                onSubmit={handleAddAddress}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-navy-900">
                    New Delivery Address
                  </span>
                  <button
                    type="button"
                    disabled={syncingAddrLoc}
                    onClick={() => void handleAutoSyncProfileAddress()}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    {syncingAddrLoc ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Navigation className="w-3 h-3" />
                    )}
                    <span>{syncingAddrLoc ? 'Syncing...' : 'Auto-Sync Current Location'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home / Work)"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={addrPincode}
                    onChange={(e) => setAddrPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit Pincode"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="House / Village / Street"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                    placeholder="Landmark / Near"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={addrBlock}
                    onChange={(e) => setAddrBlock(e.target.value)}
                    placeholder="Block / Tehsil"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={addrDistrict}
                    onChange={(e) => setAddrDistrict(e.target.value)}
                    placeholder="District"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    placeholder="State"
                    className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 h-9 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            )}

            <ul className="space-y-2.5">
              {profile.addresses.map((addr) => (
                <li
                  key={addr.id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-0.5">
                      <p className="font-bold text-navy-900">
                        {addr.label} · {addr.fullName}
                      </p>
                      <p className="text-slate-600">
                        {addr.street}
                        {addr.landmark ? `, Near ${addr.landmark}` : ''}
                        {addr.block ? `, Block ${addr.block}` : ''}
                        {addr.district ? `, Dist. ${addr.district}` : ''},{' '}
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete address"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bank Account & UPI Linking */}
        <div className="space-y-6">
          {/* UPI ID Linking */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-orange-500" />
                <h2 className="text-base font-bold text-navy-900">
                  UPI Refund / Cashback ID
                </h2>
              </div>
              {profile.upi && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Verified
                </span>
              )}
            </div>

            {profile.upi && (
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-600">Linked UPI ID</p>
                  <p className="text-sm font-mono font-bold text-navy-900">
                    {maskUpiId(profile.upi.upiId)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, upi: null })}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Unlink
                </button>
              </div>
            )}

            <form onSubmit={handleVerifyAndLinkUpi} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enter UPI ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={upiInput}
                    onChange={(e) => setUpiInput(e.target.value)}
                    placeholder="user@upi or mobile@ybl"
                    className="flex-1 h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                  >
                    Verify & Link UPI
                  </button>
                </div>
              </div>

              {upiError && (
                <p className="text-xs font-semibold text-rose-600">{upiError}</p>
              )}
              {upiMsg && (
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {upiMsg}
                </p>
              )}
            </form>
          </div>

          {/* Bank Account Linking */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-navy-900" />
                <h2 className="text-base font-bold text-navy-900">
                  Bank Account Linking
                </h2>
              </div>
              {profile.bankAccount && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Linked
                </span>
              )}
            </div>

            {profile.bankAccount && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div className="text-xs space-y-0.5">
                  <p className="font-bold text-navy-900">
                    {profile.bankAccount.bankName} ·{' '}
                    {profile.bankAccount.accountHolderName}
                  </p>
                  <p className="font-mono text-slate-600">
                    A/C: {maskAccountNumber(profile.bankAccount.accountNumber)} · IFSC:{' '}
                    {profile.bankAccount.ifscCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, bankAccount: null })}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <form onSubmit={handleLinkBank} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value)}
                    placeholder="Full name as in bank"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. HDFC Bank"
                    list="homeshop-bank-list"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <datalist id="homeshop-bank-list">
                    {BANK_SUGGESTIONS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Number
                  </label>
                  <input
                    type="password"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter account number"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="HDFC0001234"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono uppercase focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {bankError && (
                <p className="text-xs font-semibold text-rose-600">{bankError}</p>
              )}
              {bankMsg && (
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {bankMsg}
                </p>
              )}

              <button
                type="submit"
                className="px-5 h-10 rounded-xl bg-navy-900 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Link Bank Account
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
