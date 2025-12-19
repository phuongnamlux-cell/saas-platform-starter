export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold mb-4">SaaS Platform</h1>
      <p className="text-lg text-gray-600">
        Welcome to your new SaaS application
      </p>
      <div className="mt-8 flex gap-4">
        <a
          href="/login"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Login
        </a>
        <a
          href="/register"
          className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Sign Up
        </a>
      </div>
    </main>
  );
}
