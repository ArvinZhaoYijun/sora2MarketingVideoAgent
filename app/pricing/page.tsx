'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';

const plans = [
  {
    name: 'FREE',
    displayName: 'Free',
    price: 0,
    period: 'forever',
    features: [
      '2 videos per day',
      'Low resolution preview',
      'Watermarked videos',
      '3 scripts per product',
      'Standard support',
    ],
    cta: 'Get Started',
    popular: false,
  },
  {
    name: 'BASIC',
    displayName: 'Basic',
    price: 29,
    period: 'month',
    features: [
      '50 videos per month',
      'HD video downloads',
      'No watermarks',
      '5 scripts per product',
      'Priority support',
      'API access',
    ],
    cta: 'Upgrade to Basic',
    popular: false,
  },
  {
    name: 'PRO',
    displayName: 'Pro',
    price: 99,
    period: 'month',
    features: [
      '100 videos per month',
      'HD & 4K downloads',
      'No watermarks',
      '10 scripts per product',
      'Priority support',
      'API access',
      'Custom branding',
      'Batch processing',
    ],
    cta: 'Upgrade to Pro',
    popular: true,
  },
  {
    name: 'ENTERPRISE',
    displayName: 'Enterprise',
    price: 299,
    period: 'month',
    features: [
      '500 videos per month',
      'Unlimited HD & 4K',
      'No watermarks',
      '20 scripts per product',
      'Dedicated support',
      'Full API access',
      'Custom branding',
      'Batch processing',
      'Custom integrations',
      'SLA guarantee',
    ],
    cta: 'Contact Sales',
    popular: false,
  },
];

export default function PricingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Link href="/" className="text-2xl font-bold text-gray-900">
              Sora2 Video Agent
            </Link>
            <Link href="/" className="text-gray-600 hover:text-gray-700">
              ← Back to home
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-extrabold text-gray-900 mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose the perfect plan for your needs. Upgrade, downgrade, or cancel anytime.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`bg-white rounded-2xl shadow-xl p-8 relative ${
                plan.popular ? 'ring-4 ring-primary-500' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  <span className="bg-primary-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    POPULAR
                  </span>
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {plan.displayName}
                </h3>
                <div className="flex items-baseline justify-center">
                  <span className="text-5xl font-extrabold text-gray-900">
                    ${plan.price}
                  </span>
                  {plan.price > 0 && (
                    <span className="text-gray-500 ml-2">/{plan.period}</span>
                  )}
                </div>
              </div>

              <ul className="space-y-4 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <svg
                      className="w-6 h-6 text-green-500 mr-3 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => {
                  if (plan.name === 'FREE') {
                    router.push('/register');
                  } else if (plan.name === 'ENTERPRISE') {
                    window.location.href = 'mailto:sales@example.com';
                  } else {
                    router.push('/dashboard?upgrade=' + plan.name);
                  }
                }}
                className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                  plan.popular
                    ? 'bg-primary-600 text-white hover:bg-primary-700'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-3xl font-bold text-center mb-8">
            Frequently Asked Questions
          </h2>

          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-semibold mb-2">
                What happens to watermarked videos?
              </h3>
              <p className="text-gray-600">
                Free users can preview videos with watermarks and low resolution.
                VIP members get full HD/4K videos without any watermarks.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-2">
                Can I buy additional credits?
              </h3>
              <p className="text-gray-600">
                Yes! You can purchase additional video credits at any time,
                regardless of your plan tier.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-2">
                How do monthly limits work?
              </h3>
              <p className="text-gray-600">
                Your video generation count resets every 30 days from your
                subscription date. Unused videos don't roll over.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-2">
                Can I cancel anytime?
              </h3>
              <p className="text-gray-600">
                Absolutely! Cancel your subscription at any time with no
                penalties. You'll retain access until the end of your billing period.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
