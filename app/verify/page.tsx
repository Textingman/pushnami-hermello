'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import { CheckCircle } from 'lucide-react';

function VerifyPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [phone, setPhone] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // Get phone parameter from URL
    // Note: browsers decode '+' as a space when it appears in query strings.
    // We defensively restore it: if the phone starts with a space (decoded '+'),
    // replace it back with '+' so the number displays correctly.
    let phoneParam = searchParams.get('phone');
    
    if (!phoneParam) {
      setError('Invalid verification link. Phone number is missing.');
      return;
    }

    // Restore '+' if it was decoded as a space (Pushnami sends +1... unencoded)
    if (phoneParam.startsWith(' ')) {
      phoneParam = '+' + phoneParam.slice(1);
    }

    setPhone(phoneParam);
  }, [searchParams]);

  // Mask phone number to show only last 4 digits
  const maskPhone = (phoneNumber: string): string => {
    if (!phoneNumber) return '';
    
    // Remove any non-digit characters
    const digits = phoneNumber.replace(/\D/g, '');
    
    if (digits.length < 4) return phoneNumber;
    
    const lastFour = digits.slice(-4);
    return `(***) ***-${lastFour}`;
  };

  const handleConfirm = () => {
    setIsRedirecting(true);

    const destination = searchParams.get('destination');
    
    if (destination) {
      // Parse the destination into base URL and its existing query string.
      // Next.js searchParams.get() fully decodes the value, so spaces, @, + etc.
      // arrive as their literal characters — we re-encode everything cleanly below.
      const qIdx = destination.indexOf('?');
      const destBase = qIdx === -1 ? destination : destination.slice(0, qIdx);
      const destQs = qIdx === -1 ? '' : destination.slice(qIdx + 1);

      // Start with the destination's own query params (already decoded by Next.js).
      const params = new Map<string, string>();
      if (destQs) {
        for (const pair of destQs.split('&')) {
          const eqIdx = pair.indexOf('=');
          if (eqIdx === -1) continue;
          params.set(pair.slice(0, eqIdx), pair.slice(eqIdx + 1));
        }
      }

      // Add/override with top-level /verify params (all except 'destination').
      // phone is now included — forwarded once, URL-encoded as %2B1XXXXXXXXXX.
      // Use the corrected phone state value (with '+' restored) for the phone key.
      searchParams.forEach((value, key) => {
        if (key === 'destination') return;
        if (key === 'phone') {
          // Use the corrected phone state ('+' restored) rather than the raw param
          params.set('phone', phone);
        } else {
          params.set(key, value);
        }
      });

      // Build the final query string using encodeURIComponent on every key and value.
      // This correctly encodes spaces as %20, + as %2B, @ as %40, etc.
      const qs = Array.from(params.entries())
        .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v))
        .join('&');

      const redirectUrl = destBase + (qs ? '?' + qs : '');
      window.location.href = redirectUrl;
    } else {
      // If no destination, show error
      setError('Invalid verification link. Destination is missing.');
      setIsRedirecting(false);
    }
  };


  return (
    <div className="min-h-screen bg-[#FFF8F2] flex items-center justify-center px-4 py-8">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl p-4 sm:p-6 md:p-8 relative before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-1.5 before:bg-[#F26B5E] before:rounded-t-2xl">
        {/* Verification Content */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-[#F26B5E] rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-[#272329]" />
          </div>
          
          <h2 className="text-xl sm:text-2xl font-bold text-[#272329] mb-6 px-2">
            Validate your number.
          </h2>
          
          {/* Phone Input Field */}
          <div className="mb-6">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full bg-gray-50 rounded-lg p-3 sm:p-4 text-lg sm:text-xl font-bold text-[#272329] tracking-wider text-center border-2 border-[#F6B26B] focus:border-[#F26B5E] focus:outline-none transition-colors"
            />
          </div>

          {/* Confirm Button */}
          <button
            onClick={handleConfirm}
            disabled={isRedirecting}
            className={`w-full py-3 sm:py-4 px-4 sm:px-6 rounded-lg text-base sm:text-lg font-semibold transition-all duration-300 ${
              isRedirecting
                ? 'bg-gray-400 cursor-not-allowed text-white'
                : 'bg-[#F26B5E] hover:bg-[#d4503f] text-[#272329] shadow-lg hover:shadow-xl !cursor-pointer'
            }`}
          >
            {isRedirecting ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Redirecting...
              </span>
            ) : (
              <span className="block sm:inline">Verify Number</span>
            )}
          </button>
        </div>

        {/* Footer */}
        <div className="text-center pt-6 border-t border-[#F6B26B]">
          <p className="text-xs text-[#4A234F]">
            Secured by Hermello
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#FFF8F2] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F26B5E] mx-auto"></div>
          <p className="mt-4 text-[#4A234F]">Loading...</p>
        </div>
      </div>
    }>
      <VerifyPageContent />
    </Suspense>
  );
}
