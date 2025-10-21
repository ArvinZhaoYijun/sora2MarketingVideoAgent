'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [productUrl, setProductUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session) {
      router.push('/login');
      return;
    }

    if (!productUrl.trim()) {
      toast.error('Please enter a product URL');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/products/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: productUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to parse product');
      }

      toast.success('Product parsed successfully!');
      router.push(`/products/${data.product.id}`);
    } catch (error) {
      console.error('Error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to parse product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">
              Sora2 Video Agent
            </h1>
            <div className="flex gap-4">
              {status === 'loading' ? (
                <div className="text-gray-600">Loading...</div>
              ) : session ? (
                <>
                  <span className="text-gray-700">{session.user?.email}</span>
                  <button
                    onClick={() => router.push('/dashboard')}
                    className="text-primary-600 hover:text-primary-700"
                  >
                    Dashboard
                  </button>
                  <button
                    onClick={() => router.push('/api/auth/signout')}
                    className="text-gray-600 hover:text-gray-700"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => router.push('/login')}
                    className="text-primary-600 hover:text-primary-700"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => router.push('/register')}
                    className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-5xl font-extrabold text-gray-900 mb-4">
            Transform Your Products Into
            <span className="text-primary-600"> Stunning Videos</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Paste your Amazon or Shopify product link and let AI generate
            professional marketing videos in seconds
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-12">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="productUrl"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Product URL
              </label>
              <input
                type="url"
                id="productUrl"
                value={productUrl}
                onChange={(e) => setProductUrl(e.target.value)}
                placeholder="https://www.amazon.com/... or https://store.myshopify.com/..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-600 text-white py-4 px-6 rounded-lg font-semibold text-lg hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Processing...' : 'Generate Videos'}
            </button>
          </form>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="text-4xl mb-4">🔗</div>
            <h3 className="text-xl font-bold mb-2">Paste Link</h3>
            <p className="text-gray-600">
              Simply paste your Amazon or Shopify product URL
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="text-4xl mb-4">✨</div>
            <h3 className="text-xl font-bold mb-2">AI Generation</h3>
            <p className="text-gray-600">
              Our AI creates multiple video scripts and generates stunning visuals
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="text-4xl mb-4">📥</div>
            <h3 className="text-xl font-bold mb-2">Download</h3>
            <p className="text-gray-600">
              Preview for free, upgrade to VIP for HD downloads
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-primary-500 to-indigo-600 rounded-2xl p-8 text-white text-center">
          <h3 className="text-3xl font-bold mb-4">Upgrade to VIP</h3>
          <p className="text-lg mb-6">
            Get unlimited HD videos, no watermarks, and priority processing
          </p>
          <button
            onClick={() => router.push('/pricing')}
            className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            View Pricing
          </button>
        </div>
      </main>
    </div>
  );
}
