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
      // The destination URL's query string may have '+' instead of '%2B' because
      // URLSearchParams decoded '%2B' to '+' when parsing. Re-encode '+' as '%2B'
      // in the query string portion of the destination.
      const fixedDestination = destination.replace(/\?(.*)/, (_match, qs) => {
        return '?' + qs.replace(/\+/g, '%2B');
      });

      // Collect any extra tracking params from the /verify URL (e.g. sub1, sub2, sub3)
      // that need to be forwarded to the Everflow destination.
      // phone is excluded here and appended LAST so it always appears at the end
      // of the final URL, matching Everflow's expected format.
      const extraParams = new URLSearchParams();
      searchParams.forEach((value, key) => {
        if (key !== 'destination' && key !== 'phone') {
          extraParams.append(key, value);
        }
      });

      // Build the redirect URL: destination + any sub params + phone last.
      // URLSearchParams.toString() encodes '+' as '+' (form-encoding), but
      // Everflow expects '%2B'. Replace any '+' with '%2B' throughout.
      const extraStr = extraParams.toString().replace(/\+/g, '%2B');
      const separator = fixedDestination.includes('?') ? '&' : '?';

      // Get the raw phone value and ensure '+' is encoded as '%2B'
      const rawPhone = searchParams.get('phone') || '';
      const encodedPhone = rawPhone.replace(/\+/g, '%2B');

      let redirectUrl = fixedDestination;
      if (extraStr) {
        redirectUrl += separator + extraStr;
      }
      if (encodedPhone) {
        redirectUrl += (redirectUrl.includes('?') ? '&' : '?') + 'phone=' + encodedPhone;
      }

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
